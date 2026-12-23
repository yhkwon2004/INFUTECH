package com.infuretro.server.service;

import com.infuretro.server.config.WardScope;
import com.infuretro.server.domain.*;
import com.infuretro.server.mqtt.MqttGateway;
import com.infuretro.server.repo.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import org.springframework.context.annotation.Lazy;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** 처방 → 장치 설정 전송 · 투여 상태 전이 · 간호 기록. */
@Service
@Transactional
public class InfusionService {
    private final InfusionRepo infusions; private final PatientRepo patients; private final PoleRepo poles;
    private final RecordRepo records; private final NurseRepo nurses; private final AlertService alerts;
    private final Broadcaster bc; private final MqttGateway mqtt;

    public InfusionService(InfusionRepo infusions, PatientRepo patients, PoleRepo poles, RecordRepo records,
                           NurseRepo nurses, AlertService alerts, Broadcaster bc, @Lazy MqttGateway mqtt) {
        this.infusions = infusions; this.patients = patients; this.poles = poles; this.records = records;
        this.nurses = nurses; this.alerts = alerts; this.bc = bc; this.mqtt = mqtt;
    }

    public record PrescribeReq(long patientId, Integer channel, String drugName, double volumeMl, Double rxRateMlh,
                               Integer dripSet, Double tareG, String prescribedBy) {}

    public Infusion prescribe(PrescribeReq r, long nurseId, String wardId) {
        Patient p = patients.findById(r.patientId()).orElseThrow(() -> notFound("환자"));
        WardScope.patient(wardId, p);
        Pole pole = poles.findByBedId(p.bed.id).orElseThrow(() -> bad("이 침상에 연결된 폴대가 없습니다"));
        WardScope.pole(wardId, pole);
        int ch = r.channel() != null ? r.channel() : freeChannel(pole.id);
        if (ch < 1 || ch > 4) throw bad("채널은 1~4 입니다");
        if (infusions.findActive(pole.id, ch).isPresent()) throw bad("CH" + ch + " 은 이미 사용 중입니다");
        if (r.volumeMl() <= 0 || r.volumeMl() > 3000) throw bad("용량을 확인하세요");
        if (r.rxRateMlh() != null && (r.rxRateMlh() < 1 || r.rxRateMlh() > 1500)) throw bad("처방 유속을 확인하세요 (1~1500 mL/h)");
        Infusion i = new Infusion();
        i.patient = p; i.poleId = pole.id; i.channel = ch; i.drugName = r.drugName();
        i.volumeMl = BigDecimal.valueOf(r.volumeMl()); i.rxRateMlh = r.rxRateMlh() == null ? null : BigDecimal.valueOf(r.rxRateMlh());
        i.dripSet = r.dripSet() == null ? 20 : r.dripSet(); i.tareG = BigDecimal.valueOf(r.tareG() == null ? 30 : r.tareG());
        i.status = Infusion.Status.PRESCRIBED; i.prescribedBy = r.prescribedBy(); i.remainingMl = i.volumeMl;
        infusions.save(i);
        records.save(InfusionRecord.of(i.id, "PRESCRIBED", String.format("%s %.0f mL · %s · %d gtt/mL · CH%d", i.drugName,
                r.volumeMl(), r.rxRateMlh() == null ? "유속 자가측정" : String.format("%.0f mL/h", r.rxRateMlh()), i.dripSet, ch), nurseId));
        sendConfig(i);
        bc.bedOfPatient(p.id);
        return i;
    }

    private int freeChannel(String poleId) {
        for (int c = 1; c <= 4; c++) if (infusions.findActive(poleId, c).isEmpty()) return c;
        throw bad("빈 채널이 없습니다");
    }

    /** 장치에 처방 정보 전송: 처방 유속이 있으면 자가측정 대신 그 값을 기준으로 감시한다. */
    public void sendConfig(Infusion i) {
        if (i.poleId == null) return;
        Map<String, Object> cmd = new HashMap<>();
        cmd.put("type", "config"); cmd.put("ch", i.channel);
        cmd.put("rx", i.rxRateMlh == null ? 0 : i.rxRateMlh.doubleValue());
        cmd.put("bag", i.volumeMl.doubleValue()); cmd.put("tare", i.tareG.doubleValue()); cmd.put("drip", i.dripSet);
        mqtt.command(i.poleId, cmd);
    }

    public Infusion transition(long id, String action, long nurseId, String wardId) {
        Infusion i = get(id, wardId);
        Instant now = Instant.now();
        switch (action) {
            case "start" -> { require(i, Infusion.Status.PRESCRIBED, Infusion.Status.PAUSED); i.status = Infusion.Status.RUNNING; if (i.startedAt == null) i.startedAt = now; }
            case "pause" -> { require(i, Infusion.Status.RUNNING); i.status = Infusion.Status.PAUSED; }
            case "resume" -> { require(i, Infusion.Status.PAUSED); i.status = Infusion.Status.RUNNING; }
            case "stop" -> { require(i, Infusion.Status.PRESCRIBED, Infusion.Status.RUNNING, Infusion.Status.PAUSED); i.status = Infusion.Status.STOPPED; i.endedAt = now; }
            case "complete" -> { require(i, Infusion.Status.RUNNING, Infusion.Status.PAUSED); i.status = Infusion.Status.COMPLETED; i.endedAt = now; }
            default -> throw bad("알 수 없는 동작: " + action);
        }
        infusions.save(i);
        String name = nurses.findById(nurseId).map(n -> n.name).orElse("");
        String kind = switch (action) { case "start" -> "STARTED"; case "pause" -> "PAUSED"; case "resume" -> "RESUMED";
            case "stop" -> "STOPPED"; default -> "COMPLETED"; };
        records.save(InfusionRecord.of(i.id, kind,
                switch (action) { case "start" -> "투여 시작"; case "pause" -> "투여 일시중지"; case "resume" -> "투여 재개";
                    case "stop" -> "투여 중단"; default -> "투여 완료"; } + " — " + name, nurseId));
        if (!i.status.active()) {
            alerts.resolveAllFor(i.id);
            if (i.poleId != null) mqtt.command(i.poleId, Map.of("type", "reset", "ch", i.channel));
        }
        bc.bedOfPatient(i.patient.id);
        return i;
    }

    public Infusion changeRate(long id, double rxRateMlh, long nurseId, String wardId) {
        Infusion i = get(id, wardId);
        if (!i.status.active()) throw bad("종료된 투여입니다");
        if (rxRateMlh < 1 || rxRateMlh > 1500) throw bad("처방 유속을 확인하세요 (1~1500 mL/h)");
        String before = i.rxRateMlh == null ? "자가측정" : i.rxRateMlh.stripTrailingZeros().toPlainString() + " mL/h";
        i.rxRateMlh = BigDecimal.valueOf(rxRateMlh);
        infusions.save(i);
        records.save(InfusionRecord.of(i.id, "RATE_CHANGED", before + " → " + String.format("%.0f mL/h", rxRateMlh), nurseId));
        alerts.resolve(Alert.Type.RATE_DEVIATION, i.id, i.poleId);
        sendConfig(i);
        bc.bedOfPatient(i.patient.id);
        return i;
    }

    public InfusionRecord note(long id, String kind, String text, long nurseId, String wardId) {
        Infusion i = get(id, wardId);
        String k = kind == null || kind.isBlank() ? "NOTE" : kind;
        if (!k.matches("NOTE|SITE_CHECK|FIVE_R|SIDE_EFFECT")) throw bad("기록 종류: NOTE, SITE_CHECK, FIVE_R, SIDE_EFFECT");
        return records.save(InfusionRecord.of(i.id, k, text, nurseId));
    }

    public void tare(String poleId, int ch) {
        mqtt.command(poleId, Map.of("type", "tare", "ch", ch));
    }

    private Infusion get(long id, String wardId) {
        Infusion i = WardScope.infusion(wardId, infusions.findById(id).orElseThrow());
        if (i.poleId != null) WardScope.pole(wardId, poles.findById(i.poleId).orElseThrow());
        return i;
    }

    private static void require(Infusion i, Infusion.Status... ok) {
        for (Infusion.Status s : ok) if (i.status == s) return;
        throw bad("현재 상태(" + i.status + ")에서는 할 수 없습니다");
    }

    static ResponseStatusException bad(String m) { return new ResponseStatusException(HttpStatus.BAD_REQUEST, m); }
    static ResponseStatusException notFound(String m) { return new ResponseStatusException(HttpStatus.NOT_FOUND, m + " 없음"); }
}
