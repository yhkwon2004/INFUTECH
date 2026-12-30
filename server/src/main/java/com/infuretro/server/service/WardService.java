package com.infuretro.server.service;

import com.infuretro.server.config.AppProperties;
import com.infuretro.server.domain.*;
import com.infuretro.server.mqtt.MqttGateway;
import com.infuretro.server.repo.*;
import com.infuretro.server.web.Views.*;
import java.time.Instant;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.context.annotation.Lazy;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.transaction.annotation.Transactional;

/** 병동 · 침상 · 투여 · 알림을 화면용 모양(Views)으로 조립한다. */
@Service
@Transactional(readOnly = true)
public class WardService {
    private final WardRepo wards; private final BedRepo beds; private final PatientRepo patients; private final PoleRepo poles;
    private final InfusionRepo infusions; private final AlertRepo alerts; private final NurseRepo nurses;
    private final MqttGateway mqtt;
    private final int offlineAfterSec;

    public WardService(WardRepo wards, BedRepo beds, PatientRepo patients, PoleRepo poles, InfusionRepo infusions,
                       AlertRepo alerts, NurseRepo nurses, @Lazy MqttGateway mqtt, AppProperties props) {
        this.wards = wards; this.beds = beds; this.patients = patients; this.poles = poles; this.infusions = infusions;
        this.alerts = alerts; this.nurses = nurses; this.mqtt = mqtt;
        this.offlineAfterSec = props.alerts().offlineAfterSec();
    }

    public Overview overview(String wardId) {
        Ward w = wards.findById(wardId).orElseThrow();
        List<Bed> bedList = beds.findByWard(wardId);
        Map<Long, Patient> byBed = patients.findActiveInWard(wardId).stream()
                .collect(Collectors.toMap(p -> p.bed.id, Function.identity()));
        Map<Long, Pole> poleByBed = poles.findByWardIdOrderById(wardId).stream().filter(p -> p.bed != null)
                .collect(Collectors.toMap(p -> p.bed.id, Function.identity()));
        List<Long> pids = byBed.values().stream().map(p -> p.id).toList();
        Map<Long, List<Infusion>> infByPatient = pids.isEmpty() ? Map.of()
                : infusions.findActiveByPatients(pids).stream().collect(Collectors.groupingBy(i -> i.patient.id));
        List<Alert> open = alerts.findOpenInWard(wardId);
        Map<Long, List<Alert>> alertByPatient = open.stream().filter(a -> a.patientId != null)
                .collect(Collectors.groupingBy(a -> a.patientId));
        List<BedView> views = new ArrayList<>();
        for (Bed b : bedList) {
            Patient p = byBed.get(b.id);
            views.add(bedView(b, p, poleByBed.get(b.id), p == null ? List.of() : infByPatient.getOrDefault(p.id, List.of()),
                    p == null ? List.of() : alertByPatient.getOrDefault(p.id, List.of())));
        }
        int normal = 0, warning = 0, emergency = 0, offline = 0, empty = 0;
        for (BedView v : views) switch (v.color()) {
            case GREEN -> normal++; case ORANGE -> warning++; case RED -> emergency++; case GRAY -> offline++; case EMPTY -> empty++;
        }
        int total = views.size();
        Counts c = new Counts(total - empty, normal, warning, emergency, offline, empty,
                total == 0 ? 0 : Math.round(100f * (total - empty) / total));
        return new Overview(w.id, w.name, c, views, open.stream().map(this::alertView).toList(), mqtt.connected(), Instant.now());
    }

    /** 폴대가 연결된 침상 하나의 최신 화면 (텔레메트리마다 방송). 침상이 없으면 empty. */
    public Optional<BedView> bedViewForPole(String poleId) {
        return poles.findById(poleId).filter(p -> p.bed != null).map(p -> bedViewForBed(p.bed));
    }

    public BedView bedViewForBed(Bed b) {
        Patient p = patients.findByBedIdAndDischargedAtIsNull(b.id).orElse(null);
        Pole pole = poles.findByBedId(b.id).orElse(null);
        List<Infusion> inf = p == null ? List.of() : infusions.findActiveByPatient(p.id);
        List<Alert> al = p == null ? List.of() : alerts.findByPatientIdOrderByCreatedAtDesc(p.id).stream()
                .filter(a -> b.room.wardId.equals(a.wardId) && a.status == Alert.Status.OPEN).toList();
        return bedView(b, p, pole, inf, al);
    }

    BedView bedView(Bed b, Patient p, Pole pole, List<Infusion> inf, List<Alert> al) {
        PoleView pv = pole == null ? null : poleView(pole);
        boolean online = pv != null && pv.online();
        Instant now = Instant.now();
        List<InfusionView> iv = inf.stream().map(i -> infusionView(i, pv, al, now)).toList();
        Color color; String text;
        if (p == null) { color = Color.EMPTY; text = "비어있음"; }
        else if (al.stream().anyMatch(a -> a.severity == Alert.Severity.EMERGENCY)) { color = Color.RED; text = topText(al); }
        else if (iv.isEmpty()) { color = Color.GRAY; text = "투여 없음"; }
        else if (!online) { color = Color.GRAY; text = "오프라인"; }
        else {
            color = iv.stream().map(InfusionView::color).max(Comparator.comparingInt(WardService::rank)).orElse(Color.GRAY);
            text = switch (color) { case RED -> "응급"; case ORANGE -> "주의"; case GREEN -> "정상"; default -> "확인 중"; };
            if (al.stream().anyMatch(a -> a.severity == Alert.Severity.WARNING) && color != Color.RED) { color = Color.ORANGE; text = topText(al); }
        }
        return new BedView(b.id, b.label, b.room.name, b.position, p == null ? null : patientView(p), pv, iv, color, text,
                al.stream().map(this::alertView).toList());
    }

    private static String topText(List<Alert> al) {
        return al.stream().min(Comparator.comparing((Alert a) -> a.severity)).map(a -> switch (a.type) {
            case FREE_FLOW -> "급속 의심"; case OCCLUSION -> "폐색 의심"; case EMPTY -> "소진"; case NURSE_CALL -> "환자 호출";
            case BACKFLOW -> "역류·외력 의심"; case POLE_FALL -> "폴대 전도 의심"; case SENSOR_FAULT -> "센서 이상";
            case LOW -> "잔량 부족"; case CHANGE_SOON -> "교체 준비"; case RATE_DEVIATION -> "속도 불일치";
            case DEVICE_OFFLINE -> "연결 끊김"; case BATTERY_LOW -> "배터리 부족"; default -> "확인 필요"; }).orElse("");
    }

    private static int rank(Color c) {
        // 한 채널이라도 확인할 수 없으면 전체를 정상으로 표시하지 않는다.
        return switch (c) { case RED -> 4; case ORANGE -> 3; case GRAY -> 2; case GREEN -> 1; case EMPTY -> 0; };
    }

    public InfusionView infusionView(Infusion i) {
        if (!i.status.active()) return infusionView(i, null, List.of(), Instant.now());
        return infusionView(i, patientPole(i.patient), alerts.findByInfusionIdAndStatus(i.id, Alert.Status.OPEN), Instant.now());
    }

    private PoleView patientPole(Patient p) {
        return p.bed == null ? null : poles.findByBedId(p.bed.id).map(this::poleView).orElse(null);
    }

    public List<InfusionView> infusionHistory(Patient p, List<Alert> history) {
        PoleView pole = patientPole(p);
        List<Alert> open = history.stream().filter(a -> a.status == Alert.Status.OPEN).toList();
        Instant now = Instant.now();
        return infusions.findByPatientIdOrderByPrescribedAtDesc(p.id).stream()
                .map(i -> infusionView(i, pole, open, now)).toList();
    }

    private InfusionView infusionView(Infusion i, PoleView pole, List<Alert> openAlerts, Instant now) {
        boolean current = pole != null && pole.online() && pole.id().equals(i.poleId)
                && i.monitoring(now, offlineAfterSec);
        // 진행 중인 투여의 측정값만 가린다. 종료된 투여의 기록은 유지한다.
        boolean showReading = current || !i.status.active();
        double pct = showReading ? i.remainingPct() : -1;
        boolean emergency = openAlerts.stream().anyMatch(a -> Objects.equals(a.infusionId, i.id) && a.severity == Alert.Severity.EMERGENCY);
        boolean deviation = openAlerts.stream().anyMatch(a -> Objects.equals(a.infusionId, i.id) && a.type == Alert.Type.RATE_DEVIATION);
        Color c;
        if (emergency || (current && "ALARM".equals(i.fsm))) c = Color.RED;
        else if (!current || pct < 0) c = Color.GRAY;
        else if (pct < 10) c = Color.RED;
        else if (deviation || pct < 30) c = Color.ORANGE;
        else c = i.hasStableFlow() ? Color.GREEN : Color.GRAY;
        float[] probs = !showReading || i.pNormal == null ? null : new float[]{i.pNormal, i.pFreeFlow, i.pOcclusion};
        return new InfusionView(i.id, i.channel, i.drugName, i.volumeMl.doubleValue(),
                i.rxRateMlh == null ? null : i.rxRateMlh.doubleValue(), i.dripSet, i.status.name(), i.startedAt,
                !showReading || i.remainingMl == null ? null : i.remainingMl.doubleValue(), pct,
                !showReading || i.flowMlh == null ? null : i.flowMlh.doubleValue(),
                current && !emergency && !deviation && i.hasFutureEta(now) ? i.etaAt : null,
                i.phase, showReading ? i.fsm : null, showReading ? i.label : null, probs, c, i.updatedAt);
    }

    public PatientView patientView(Patient p) {
        String masked = p.maskedName();
        return new PatientView(p.id, masked, masked, p.birthDate, p.sex,
                p.nurse == null ? null : p.nurse.id, p.nurse == null ? null : p.nurse.name,
                p.bed == null ? null : p.bed.label, p.admittedAt);
    }

    public PoleView poleView(Pole p) {
        boolean online = p.online && p.lastSeenAt != null && !p.lastSeenAt.isBefore(Instant.now().minusSeconds(offlineAfterSec));
        return new PoleView(p.id, online, p.lastSeenAt, p.batteryPct, p.charging, p.usbPower, p.rssi, p.fw);
    }

    public AlertView alertView(Alert a) {
        Patient p = a.patientId == null ? null : patients.findById(a.patientId).orElse(null);
        if (p != null && p.bed != null && !Objects.equals(a.wardId, p.bed.room.wardId)) p = null;
        String assigned = a.assignedNurseId == null ? null : nurses.findById(a.assignedNurseId).map(n -> n.name).orElse(null);
        String acker = a.ackedBy == null ? null : nurses.findById(a.ackedBy).map(n -> n.name).orElse(null);
        return new AlertView(a.id, a.type.name(), a.severity.name(), a.status.name(), a.message, a.patientId,
                p == null ? null : p.maskedName(), p == null || p.bed == null ? null : p.bed.label, a.infusionId, a.channel,
                a.poleId, a.pFreeFlow, a.pOcclusion, a.serverLabel, a.pattern, a.createdAt, a.updatedAt, a.occurrences,
                a.assignedNurseId, assigned, a.escalationLevel, a.ackedAt, acker, a.snoozedUntil);
    }

    public PatientStatus patientStatus(long patientId) {
        Patient p = patients.findById(patientId).filter(x -> x.dischargedAt == null)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        PoleView pole = patientPole(p);
        boolean online = pole != null && pole.online();
        List<Alert> al = alerts.findByPatientIdOrderByCreatedAtDesc(p.id).stream().filter(a -> a.status == Alert.Status.OPEN).toList();
        Instant now = Instant.now();
        List<InfusionView> iv = infusions.findActiveByPatient(p.id).stream().map(i -> infusionView(i, pole, al, now)).toList();
        Color c = al.stream().anyMatch(a -> a.severity == Alert.Severity.EMERGENCY) ? Color.RED
                : iv.stream().map(InfusionView::color).max(Comparator.comparingInt(WardService::rank)).orElse(Color.GRAY);
        String text;
        if (c == Color.RED) text = "수액 상태를 간호사에게 확인해 주세요";
        else if (al.stream().anyMatch(a -> a.type == Alert.Type.RATE_DEVIATION)) text = "수액 속도 확인이 필요해요";
        else if (c == Color.ORANGE) text = "수액이 얼마 남지 않았어요";
        else if (al.stream().anyMatch(a -> a.type == Alert.Type.NURSE_CALL)) text = "간호사 호출을 보냈어요";
        else if (iv.isEmpty()) text = "처방 대기 중";
        else if (!online) text = "기기 연결이 끊겼어요";
        else if (c == Color.GREEN) text = "수액 투여 중이에요";
        else if (iv.stream().allMatch(i -> "PAUSED".equals(i.status()))) text = "투여가 일시 중지됐어요";
        else if (iv.stream().allMatch(i -> "PRESCRIBED".equals(i.status()))) text = "투여 준비 중이에요";
        else text = "수액 상태를 확인하고 있어요";
        var home = new HomePatient(p.id, p.name, p.bed == null ? null : p.bed.label, p.nurse == null ? null : p.nurse.name);
        return new PatientStatus(home, iv.stream().map(HomeInfusion::of).toList(), c, text, online, now);
    }
}
