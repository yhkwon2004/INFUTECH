package com.infuretro.server.service;

import com.infuretro.server.config.AppProperties;
import com.infuretro.server.config.WardScope;
import com.infuretro.server.domain.*;
import com.infuretro.server.mqtt.MqttGateway;
import com.infuretro.server.repo.*;
import java.time.Instant;
import java.util.*;
import org.springframework.context.annotation.Lazy;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

/**
 * 알림 생성 · 중복 억제 · 확인 · 위임 · 일시 정지 · 승격.
 * 같은 투여(또는 같은 폴대)의 같은 유형 알림이 열려 있으면 새로 만들지 않고 횟수만 올린다.
 */
@Service
@Transactional
public class AlertService {
    private final AlertRepo alerts; private final RecordRepo records; private final NurseRepo nurses;
    private final Broadcaster bc; private final PushService push; private final MqttGateway mqtt;
    private final AppProperties.Alerts cfg;
    private final PatientRepo patients;

    public AlertService(AlertRepo alerts, RecordRepo records, NurseRepo nurses, Broadcaster bc, PushService push,
                        @Lazy MqttGateway mqtt, AppProperties props, PatientRepo patients) {
        this.alerts = alerts; this.records = records; this.nurses = nurses; this.bc = bc; this.push = push; this.mqtt = mqtt;
        this.cfg = props.alerts();
        this.patients = patients;
    }

    /** 알림 발생에 필요한 문맥 */
    public record Ctx(String wardId, Patient patient, Infusion infusion, String poleId, Integer channel) {
        public static Ctx of(Infusion i, String poleId) {
            Patient p = i.patient;
            return new Ctx(p.bed == null ? null : p.bed.room.wardId, p, i, poleId, i.channel);
        }
    }

    public record Extra(String deviceEventId, Float pFreeFlow, Float pOcclusion, String serverLabel, String pattern, String suffix) {
        public static final Extra NONE = new Extra(null, null, null, null, null, null);
    }

    public Alert raise(Alert.Type type, Ctx ctx, Extra ex) {
        // 최초 호출은 잠글 알림 행이 없으므로 앱과 침상 버튼 모두 환자 행부터 잠근다.
        // 기존 호출은 확인 요청과 같은 알림 행도 잠가 횟수 갱신이 확인을 덮어쓰지 않게 한다.
        if (type == Alert.Type.NURSE_CALL)
            patients.findForNurseCall(ctx.patient().id)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "환자 없음"));
        if (ex.deviceEventId() != null && alerts.existsByDeviceEventId(ex.deviceEventId())) return null;   // QoS1 재전송
        Long infId = ctx.infusion() == null ? null : ctx.infusion().id;
        Optional<Alert> open = type == Alert.Type.NURSE_CALL
                ? alerts.findFirstByPatientIdAndWardIdAndTypeAndStatusOrderByCreatedAtDesc(
                        ctx.patient().id, ctx.wardId(), type, Alert.Status.OPEN)
                : alerts.findOpen(type, infId, ctx.poleId());
        if (open.isPresent()) {
            Alert a = open.get();
            // 장치 이벤트 · 환자 호출만 '반복 발생'으로 센다. 규칙 엔진이 주기적으로 다시 확인한 것은 문구만 갱신한다.
            boolean repeat = ex.deviceEventId() != null || type == Alert.Type.NURSE_CALL;
            String msg = type.text + (ex.suffix() == null ? "" : " · " + ex.suffix());
            if (!repeat && msg.equals(a.message)) return a;
            if (repeat) a.occurrences++;
            a.message = msg; a.updatedAt = Instant.now();
            if (type == Alert.Type.NURSE_CALL) a.poleId = ctx.poleId();
            if (ex.pFreeFlow() != null) { a.pFreeFlow = ex.pFreeFlow(); a.pOcclusion = ex.pOcclusion(); a.pattern = ex.pattern(); }
            alerts.save(a);
            bc.alert(a, repeat ? "repeat" : "updated");
            return a;
        }
        Alert a = new Alert();
        a.type = type; a.severity = type.severity; a.wardId = ctx.wardId();
        a.patientId = ctx.patient() == null ? null : ctx.patient().id;
        a.infusionId = infId; a.poleId = ctx.poleId(); a.channel = ctx.channel();
        a.message = type.text + (ex.suffix() == null ? "" : " · " + ex.suffix());
        a.deviceEventId = ex.deviceEventId(); a.pFreeFlow = ex.pFreeFlow(); a.pOcclusion = ex.pOcclusion();
        a.serverLabel = ex.serverLabel(); a.pattern = ex.pattern();
        a.assignedNurseId = ctx.patient() == null || ctx.patient().nurse == null ? null : ctx.patient().nurse.id;
        if (a.severity == Alert.Severity.EMERGENCY) a.nextNotifyAt = Instant.now().plusSeconds(cfg.escalateAfterSec());
        alerts.save(a);
        if (infId != null) records.save(InfusionRecord.of(infId, "ALERT", a.message, null));
        bc.alert(a, "created");
        if (a.severity != Alert.Severity.INFO) {
            String where = ctx.patient() != null && ctx.patient().bed != null ? ctx.patient().bed.label : ctx.poleId();
            push.toNurse(a.assignedNurseId, "[" + label(a.severity) + "] " + where, a.message);
            if (type == Alert.Type.NURSE_CALL) push.toPatient(a.patientId, "호출 접수", "간호사에게 호출을 보냈어요.");
        }
        return a;
    }

    /** 장치 이벤트 · 서버 규칙이 사라졌을 때 (예: 오프라인 → 온라인) 열린 알림 자동 해제 */
    public void resolve(Alert.Type type, Long infusionId, String poleId) {
        alerts.findOpen(type, infusionId, poleId).ifPresent(a -> {
            a.status = Alert.Status.RESOLVED; a.resolvedAt = Instant.now(); a.updatedAt = a.resolvedAt;
            alerts.save(a); bc.alert(a, "resolved");
        });
    }

    public void resolveAllFor(Long infusionId) {
        for (Alert a : alerts.findByInfusionIdAndStatus(infusionId, Alert.Status.OPEN)) {
            a.status = Alert.Status.RESOLVED; a.resolvedAt = Instant.now(); a.updatedAt = a.resolvedAt;
            alerts.save(a); bc.alert(a, "resolved");
        }
    }

    public Alert ack(long id, long nurseId, String wardId) {
        Alert a = get(id, wardId);
        if (a.status != Alert.Status.OPEN) return a;
        a.status = Alert.Status.ACKED; a.ackedBy = nurseId; a.ackedAt = Instant.now(); a.updatedAt = a.ackedAt;
        alerts.save(a);
        String who = nurses.findById(nurseId).map(n -> n.name).orElse("");
        if (a.infusionId != null) records.save(InfusionRecord.of(a.infusionId, "ACK", a.type.text + " — " + who + " 확인", nurseId));
        // 장치에 확인 전달 → 부저 정지 · 상태기계 RECOVER
        if (a.poleId != null && a.channel != null && (a.type == Alert.Type.FREE_FLOW || a.type == Alert.Type.OCCLUSION
                || a.type == Alert.Type.BACKFLOW || a.type == Alert.Type.EMPTY))
            mqtt.command(a.poleId, Map.of("type", "ack", "ch", a.channel, "id", String.valueOf(a.id)));
        else if (a.poleId != null && a.type == Alert.Type.POLE_FALL)       // ch 없는 ack = 폴대 단위 경보 확인
            mqtt.command(a.poleId, Map.of("type", "ack", "id", String.valueOf(a.id)));
        bc.alert(a, "acked");
        if (a.type == Alert.Type.NURSE_CALL) push.toPatient(a.patientId, "간호사 확인", who + " 간호사가 확인했어요.");
        return a;
    }

    public Alert assign(long id, long nurseId, String wardId) {
        Alert a = get(id, wardId);
        WardScope.nurse(wardId, nurses.findById(nurseId).orElseThrow());
        a.assignedNurseId = nurseId; a.updatedAt = Instant.now();
        alerts.save(a); bc.alert(a, "updated");
        push.toNurse(nurseId, "알림 위임", a.message);
        return a;
    }

    public Alert snooze(long id, int minutes, String wardId) {
        Alert a = get(id, wardId);
        a.snoozedUntil = Instant.now().plusSeconds(60L * minutes);
        if (a.nextNotifyAt != null) a.nextNotifyAt = a.snoozedUntil;
        a.updatedAt = Instant.now();
        alerts.save(a); bc.alert(a, "updated");
        return a;
    }

    /** 주의 · 정보 알림 일괄 N분 무음 (응급은 무음 불가) */
    public int muteAll(String wardId, int minutes) {
        int n = 0;
        for (Alert a : alerts.findOpenInWard(wardId))
            if (a.severity != Alert.Severity.EMERGENCY) { snooze(a.id, minutes, wardId); n++; }
        return n;
    }

    /** 응급 알림 미확인 → 승격 · 재알림 (RuleEngine 이 주기적으로 호출) */
    public void escalateDue() {
        Instant now = Instant.now();
        for (Alert a : alerts.findDueForRenotify(now)) {
            if (a.snoozedUntil != null && a.snoozedUntil.isAfter(now)) continue;
            a.escalationLevel++;
            a.nextNotifyAt = now.plusSeconds(cfg.renotifyEverySec());
            a.updatedAt = now;
            alerts.save(a);
            bc.alert(a, "escalated");
            push.toNurse(a.assignedNurseId, "[재알림] 미확인 응급", a.message);
            if (a.escalationLevel == 1 && a.wardId != null)
                nurses.findByWardIdAndRole(a.wardId, Nurse.Role.HEAD).forEach(h -> push.toNurse(h.id, "[승격] 미확인 응급", a.message));
        }
    }

    private Alert get(long id, String wardId) {
        Alert alert = alerts.findForUpdate(id).orElseThrow();
        WardScope.require(wardId, alert.wardId);
        return alert;
    }

    private static String label(Alert.Severity s) {
        return switch (s) { case EMERGENCY -> "응급"; case WARNING -> "주의"; case INFO -> "정보"; };
    }
}
