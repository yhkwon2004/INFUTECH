package com.infuretro.server.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.infuretro.server.config.AppProperties;
import com.infuretro.server.domain.*;
import com.infuretro.server.repo.*;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 장치 MQTT · HTTPS 메시지 처리.
 *   telemetry → 폴대 상태 · 채널별 최신값 갱신, 10초마다 시계열 저장, 화면 방송
 *   event     → 알림 생성 (CNN 이상은 서버에서 같은 가중치로 재검증) · 간호 기록
 *   status    → 온라인/오프라인 (LWT) · 자기소개(자동 등록) · 제거(removed)
 */
@Service
@Transactional
public class DeviceIngestService {
    private static final Logger log = LoggerFactory.getLogger(DeviceIngestService.class);
    private static final long SAMPLE_EVERY_MS = 10_000;
    private final PoleRepo poles; private final InfusionRepo infusions; private final SampleRepo samples;
    private final RecordRepo records; private final AlertService alertSvc; private final Broadcaster bc;
    private final CnnModel cnn; private final PatientRepo patients; private final InfusionService infusionSvc;
    private final int offlineAfterSec;
    private final Map<Long, Long> lastSample = new ConcurrentHashMap<>();

    public DeviceIngestService(PoleRepo poles, InfusionRepo infusions, SampleRepo samples, RecordRepo records,
                               AlertService alertSvc, Broadcaster bc, CnnModel cnn, PatientRepo patients,
                               @org.springframework.context.annotation.Lazy InfusionService infusionSvc, AppProperties props) {
        this.offlineAfterSec = props.alerts().offlineAfterSec();
        this.patients = patients; this.infusionSvc = infusionSvc;
        this.poles = poles; this.infusions = infusions; this.samples = samples; this.records = records;
        this.alertSvc = alertSvc; this.bc = bc; this.cnn = cnn;
    }

    private Pole pole(String id) {
        return poles.findById(id).orElseGet(() -> {
            Pole p = new Pole(); p.id = id;
            log.info("새 폴대 자동 등록: {} (침상 연결 필요)", id);
            return poles.save(p);
        });
    }

    private void updatePole(Pole p, JsonNode n, Instant measuredAt) {
        boolean wasOffline = !p.online;
        p.online = true; p.lastSeenAt = measuredAt;
        JsonNode bat = n.path("bat");
        if (!bat.isMissingNode()) {
            p.batteryPct = bat.path("pct").asInt(); p.batteryMv = bat.path("mv").asInt();
            p.charging = bat.path("chg").asBoolean(); p.usbPower = bat.path("usb").asBoolean();
        }
        if (n.has("rssi")) p.rssi = n.get("rssi").asInt();
        if (n.has("fw")) p.fw = n.get("fw").asText();
        poles.save(p);
        if (wasOffline) alertSvc.resolve(Alert.Type.DEVICE_OFFLINE, null, p.id);
    }

    public void onTelemetry(String poleId, JsonNode n) {
        Instant received = Instant.now();
        JsonNode ts = n.path("ts");
        if (!ts.isMissingNode() && (!ts.isIntegralNumber() || !ts.canConvertToLong())) return;
        // NTP 동기화 전 펌웨어(ts=0)와 시각이 없는 장치는 수신 시각을 쓴다.
        Instant measured = ts.longValue() == 0 ? received : Instant.ofEpochMilli(ts.longValue());
        if (measured.isBefore(received.minusSeconds(offlineAfterSec))
                || measured.isAfter(received.plusSeconds(offlineAfterSec))) return;
        if (measured.isAfter(received)) measured = received;

        Pole p = poles.findForTelemetry(poleId).orElseGet(() -> pole(poleId));
        // 폴대 정보는 최신 프레임만 갱신한다. 일부 채널이 빠진 프레임은 채널별로 순서를 따진다.
        boolean updated = p.lastSeenAt == null || measured.isAfter(p.lastSeenAt);
        if (updated) updatePole(p, n, measured);
        else if (!p.online) return;
        for (JsonNode c : n.path("ch")) {
            int ch = c.path("i").asInt();
            Infusion inf = infusions.findActive(poleId, ch).orElse(null);
            if (inf == null) continue;                       // 처방이 없는 갈고리
            if (measured.isBefore(inf.prescribedAt) || (inf.updatedAt != null && !measured.isAfter(inf.updatedAt))) continue;
            inf.phase = c.path("ph").asText(null);
            inf.fsm = c.path("fsm").asText(null);
            String lab = c.path("lab").asText("");
            inf.label = lab.isEmpty() ? null : lab;
            JsonNode pr = c.path("p");
            if (pr.isArray() && pr.size() == 3) {
                inf.pNormal = (float) pr.get(0).asDouble(); inf.pFreeFlow = (float) pr.get(1).asDouble();
                inf.pOcclusion = (float) pr.get(2).asDouble();
            } else inf.pNormal = inf.pFreeFlow = inf.pOcclusion = null;
            if ("IDLE".equals(inf.phase)) {
                inf.weightG = null; inf.remainingMl = null; inf.flowMlh = null; inf.etaAt = null;
            } else {
                // 누락된 숫자를 0으로 해석하면 소진·유속 이탈로 잘못 표시된다.
                inf.weightG = number(c.path("w"), 2);
                BigDecimal rem = number(c.path("rem"), 1);
                inf.remainingMl = rem == null || rem.signum() < 0 ? null : rem.min(inf.volumeMl);
                inf.flowMlh = "MONITOR".equals(inf.phase) ? number(c.path("flow"), 1) : null;
                JsonNode eta = c.path("eta");
                inf.etaAt = "MONITOR".equals(inf.phase) && eta.canConvertToInt() && eta.asDouble() > 0
                        ? measured.plusSeconds((long) Math.ceil(eta.asDouble())) : null;
            }
            inf.updatedAt = measured;
            if (inf.status == Infusion.Status.PRESCRIBED && "MONITOR".equals(inf.phase)) {   // 장치가 감시를 시작하면 투여 시작으로 본다
                inf.status = Infusion.Status.RUNNING; inf.startedAt = measured;
                records.save(InfusionRecord.of(inf.id, "STARTED", "장치 감시 시작 — 투여 시작", null));
            }
            infusions.save(inf);
            updated = true;
            Long last = lastSample.get(inf.id);
            if (inf.weightG != null && (last == null || measured.toEpochMilli() - last >= SAMPLE_EVERY_MS)) {
                TelemetrySample s = new TelemetrySample();
                s.infusionId = inf.id; s.ts = measured; s.weightG = inf.weightG.floatValue();
                s.flowMlh = inf.flowMlh == null ? null : inf.flowMlh.floatValue();
                s.remainingMl = inf.remainingMl == null ? null : inf.remainingMl.floatValue();
                s.label = inf.label; s.pFreeFlow = inf.pFreeFlow; s.pOcclusion = inf.pOcclusion;
                samples.save(s);
                lastSample.put(inf.id, measured.toEpochMilli());
            }
        }
        if (updated) bc.bedOfPole(poleId);
    }

    public void onEvent(String poleId, JsonNode n) {
        Pole p = pole(poleId);
        String type = n.path("type").asText();
        int ch = n.path("ch").asInt(0);
        String evId = n.path("id").asText(null);
        Infusion inf = ch > 0 ? infusions.findActive(poleId, ch).orElse(null) : null;
        Float pff = null, poc = null; String pattern = null, serverLabel = null;
        JsonNode pr = n.path("p");
        if (pr.isArray() && pr.size() == 3) { pff = (float) pr.get(1).asDouble(); poc = (float) pr.get(2).asDouble(); }
        JsonNode pat = n.path("pat");
        if (pat.isArray() && pat.size() == 16) {
            int[] S = new int[16];
            StringBuilder sb = new StringBuilder();
            for (int i = 0; i < 16; i++) { S[i] = pat.get(i).asInt(); sb.append(i == 0 ? "" : ",").append(S[i]); }
            pattern = sb.toString();
            serverLabel = CnnModel.argmax(cnn.forward(S));
        }
        AlertService.Extra ex = new AlertService.Extra(evId, pff, poc, serverLabel, pattern, null);
        switch (type) {
            case "ALARM_FREE_FLOW", "ALARM_OCCLUSION" -> {
                if (inf == null) return;
                Alert.Type t = type.endsWith("FREE_FLOW") ? Alert.Type.FREE_FLOW : Alert.Type.OCCLUSION;
                String expect = t.name();
                String suffix = String.format("CH%d · 확률 %.0f%%%s", ch, 100 * (t == Alert.Type.FREE_FLOW ? nz(pff) : nz(poc)),
                        serverLabel != null && !serverLabel.equals(expect) ? " · 서버 재검증 " + serverLabel : "");
                alertSvc.raise(t, AlertService.Ctx.of(inf, poleId),
                        new AlertService.Extra(evId, pff, poc, serverLabel, pattern, suffix));
            }
            case "ALARM_BACKFLOW" -> {                       // 무게 역증가 — 장치의 물리 규칙(트랙 2) 판정
                if (inf == null) return;
                alertSvc.resolve(Alert.Type.OCCLUSION, inf.id, poleId);   // 폐색으로 먼저 알린 뒤 역류로 바뀐 경우
                alertSvc.raise(Alert.Type.BACKFLOW, AlertService.Ctx.of(inf, poleId),
                        new AlertService.Extra(evId, pff, poc, null, pattern, "CH" + ch));
            }
            case "POLE_FALL" -> alertSvc.raise(Alert.Type.POLE_FALL, poleCtx(p), new AlertService.Extra(evId, null, null, null, null, null));
            case "POLE_UPRIGHT" -> alertSvc.resolve(Alert.Type.POLE_FALL, null, poleId);
            case "POLE_IMPACT" -> {
                for (int c = 1; c <= 4; c++) infusions.findActive(poleId, c)
                        .ifPresent(i -> records.save(InfusionRecord.of(i.id, "IMPACT", "폴대 충격 · 흔들림 감지", null)));
            }
            case "SENSOR_FAULT" -> {
                AlertService.Ctx ctx = inf != null ? AlertService.Ctx.of(inf, poleId) : poleCtx(p);
                alertSvc.raise(Alert.Type.SENSOR_FAULT, ctx, new AlertService.Extra(evId, null, null, null, null, "CH" + ch));
            }
            case "SENSOR_OK" -> alertSvc.resolve(Alert.Type.SENSOR_FAULT, inf == null ? null : inf.id, poleId);
            case "EMPTY" -> { if (inf != null) alertSvc.raise(Alert.Type.EMPTY, AlertService.Ctx.of(inf, poleId), ex); }
            case "LOW" -> { if (inf != null) alertSvc.raise(Alert.Type.LOW, AlertService.Ctx.of(inf, poleId), ex); }
            case "BAG_CHANGED", "BAG_HUNG" -> { if (inf != null) records.save(InfusionRecord.of(inf.id, "BAG_CHANGED", "수액백 걸림 · 교체 감지 (CH" + ch + ")", null)); }
            case "BAG_REMOVED" -> { if (inf != null) records.save(InfusionRecord.of(inf.id, "BAG_REMOVED", "수액백 미감지 · 소진 또는 분리 여부 확인 (CH" + ch + ")", null)); }
            case "MONITOR_START" -> { if (inf != null) records.save(InfusionRecord.of(inf.id, "MONITOR", "기준 유속 확정 · 이상 감시 시작", null)); }
            case "RECOVERED" -> {
                if (inf != null) {
                    records.save(InfusionRecord.of(inf.id, "RECOVERED", "유속 패턴 정상 회복", null));
                    alertSvc.resolve(Alert.Type.FREE_FLOW, inf.id, poleId);
                    alertSvc.resolve(Alert.Type.OCCLUSION, inf.id, poleId);
                    alertSvc.resolve(Alert.Type.BACKFLOW, inf.id, poleId);
                }
            }
            case "CALL_BUTTON" -> {
                // 호출 버튼은 채널과 무관 — 그 침상 환자 단위 알림
                AlertService.Ctx ctx = poleCtx(p);
                if (ctx.patient() != null) alertSvc.raise(Alert.Type.NURSE_CALL, ctx, ex);
            }
            case "BATTERY_LOW" -> alertSvc.raise(Alert.Type.BATTERY_LOW, poleCtx(p), ex);
            default -> log.debug("무시한 이벤트 {} {}", poleId, type);
        }
        bc.bedOfPole(poleId);
    }

    public void onStatus(String poleId, JsonNode n) {
        Pole p = pole(poleId);
        boolean online = n.path("online").asBoolean(false);
        if (n.path("removed").asBoolean(false)) {           // 장치가 스스로 빠짐(leave): 오프라인 경보 없이 정리
            p.online = false; poles.save(p);
            alertSvc.resolve(Alert.Type.DEVICE_OFFLINE, null, poleId);
            alertSvc.resolve(Alert.Type.POLE_FALL, null, poleId);
            log.info("폴대 제거(leave): {}", poleId);
            bc.bedOfPole(poleId);
            return;
        }
        if (n.has("fw")) p.fw = n.get("fw").asText();
        String boot = n.has("boot") ? n.get("boot").asText() : null;
        boolean rebooted = boot != null && !boot.equals(p.bootId);   // 오프라인 감지 전에 재부팅한 경우도 재접속으로 본다
        if (boot != null) p.bootId = boot;
        boolean changed = p.online != online || (online && rebooted);
        p.online = online;
        if (online) p.lastSeenAt = Instant.now();
        poles.save(p);
        if (!online && changed && p.bed != null) alertSvc.raise(Alert.Type.DEVICE_OFFLINE, poleCtx(p), AlertService.Extra.NONE);
        if (online) alertSvc.resolve(Alert.Type.DEVICE_OFFLINE, null, poleId);
        // 장치가 (재)접속하면 진행 중 처방을 다시 내려 보낸다 — 재부팅 뒤에도 채널 설정이 복원된다
        if (online && changed) for (int c = 1; c <= 4; c++) infusions.findActive(poleId, c).ifPresent(infusionSvc::sendConfig);
        bc.bedOfPole(poleId);
    }

    AlertService.Ctx poleCtx(Pole p) {
        if (p.bed == null) return new AlertService.Ctx(p.wardId, null, null, p.id, null);
        Patient pt = patients.findByBedIdAndDischargedAtIsNull(p.bed.id).orElse(null);
        return new AlertService.Ctx(p.bed.room.wardId, pt, null, p.id, null);
    }

    private static float nz(Float f) { return f == null ? 0f : f; }

    private static BigDecimal number(JsonNode value, int scale) {
        return value.isNumber() && Double.isFinite(value.asDouble())
                ? value.decimalValue().setScale(scale, RoundingMode.HALF_UP) : null;
    }
}
