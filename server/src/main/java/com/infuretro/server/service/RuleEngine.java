package com.infuretro.server.service;

import com.infuretro.server.config.AppProperties;
import com.infuretro.server.domain.*;
import com.infuretro.server.repo.*;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * 서버 규칙 (5초마다): 폴대 오프라인 · 배터리 부족 · 종료 임박 · 처방 대비 속도 불일치 · 응급 미확인 승격,
 * 그리고 1시간마다 투여량 자동 기록.
 */
@Component
public class RuleEngine {
    private final PoleRepo poles; private final InfusionRepo infusions; private final PatientRepo patients;
    private final RecordRepo records; private final AlertService alerts; private final Broadcaster bc;
    private final AppProperties.Alerts cfg;
    private final Map<Long, Instant> deviationSince = new ConcurrentHashMap<>();
    private final Map<Long, Instant> lastHourly = new ConcurrentHashMap<>();
    private final Map<Long, Double> hourlyBase = new ConcurrentHashMap<>();

    public RuleEngine(PoleRepo poles, InfusionRepo infusions, PatientRepo patients, RecordRepo records,
                      AlertService alerts, Broadcaster bc, AppProperties props) {
        this.poles = poles; this.infusions = infusions; this.patients = patients; this.records = records;
        this.alerts = alerts; this.bc = bc; this.cfg = props.alerts();
    }

    @Scheduled(fixedDelay = 5000, initialDelay = 5000)
    @Transactional
    public void tick() {
        Instant now = Instant.now();
        for (Pole p : poles.findAll()) {
            if (p.online && p.lastSeenAt != null && p.lastSeenAt.isBefore(now.minusSeconds(cfg.offlineAfterSec()))) {
                p.online = false; poles.save(p);
                if (p.bed != null) alerts.raise(Alert.Type.DEVICE_OFFLINE, ctx(p), new AlertService.Extra(null, null, null, null, null,
                        "마지막 수신 " + Duration.between(p.lastSeenAt, now).toSeconds() + "초 전"));
                bc.bedOfPole(p.id);
            }
            if (p.bed != null && p.online && p.batteryPct != null) {
                if (p.batteryPct < cfg.batteryLowPct() && !Boolean.TRUE.equals(p.usbPower))
                    alerts.raise(Alert.Type.BATTERY_LOW, ctx(p), new AlertService.Extra(null, null, null, null, null, p.batteryPct + "%"));
                else if (p.batteryPct >= cfg.batteryLowPct() + 5 || Boolean.TRUE.equals(p.usbPower))
                    alerts.resolve(Alert.Type.BATTERY_LOW, null, p.id);
            }
        }
        for (Infusion i : infusions.findRunning()) {
            Pole pole = i.poleId == null ? null : poles.findById(i.poleId).orElse(null);
            if (pole == null || !pole.online || !i.monitoring(now, cfg.offlineAfterSec())) {
                deviationSince.remove(i.id);
                continue;
            }
            // 종료 임박
            if (i.hasFutureEta(now) && i.etaAt.isBefore(now.plusSeconds(60L * cfg.changeSoonMin())))
                alerts.raise(Alert.Type.CHANGE_SOON, AlertService.Ctx.of(i, i.poleId),
                        new AlertService.Extra(null, null, null, null, null, "약 " + Math.max(1, Duration.between(now, i.etaAt).toMinutes()) + "분 남음"));
            // 처방 대비 속도 불일치 (지속될 때만)
            if (i.rxRateMlh != null && i.flowMlh != null) {
                double rx = i.rxRateMlh.doubleValue(), dev = 100 * (i.flowMlh.doubleValue() - rx) / rx;
                if (Math.abs(dev) > cfg.rateDeviationPct()) {
                    Instant since = deviationSince.computeIfAbsent(i.id, k -> now);
                    if (Duration.between(since, now).toSeconds() >= cfg.rateDeviationSec())
                        alerts.raise(Alert.Type.RATE_DEVIATION, AlertService.Ctx.of(i, i.poleId), new AlertService.Extra(null, null, null, null, null,
                                String.format("측정 %.0f / 처방 %.0f mL/h (%+.0f%%)", i.flowMlh.doubleValue(), rx, dev)));
                } else {
                    deviationSince.remove(i.id);
                    alerts.resolve(Alert.Type.RATE_DEVIATION, i.id, i.poleId);
                }
            } else deviationSince.remove(i.id);
            // 1시간 투여량 자동 기록
            if (i.remainingMl != null) {
                Instant last = lastHourly.computeIfAbsent(i.id, k -> now);
                hourlyBase.putIfAbsent(i.id, i.remainingMl.doubleValue());
                if (Duration.between(last, now).toMinutes() >= 60) {
                    double given = hourlyBase.get(i.id) - i.remainingMl.doubleValue();
                    records.save(InfusionRecord.of(i.id, "HOURLY", String.format("지난 1시간 투여 %.0f mL · 잔량 %.0f mL · 평균 %.0f mL/h",
                            given, i.remainingMl.doubleValue(), given), null));
                    lastHourly.put(i.id, now); hourlyBase.put(i.id, i.remainingMl.doubleValue());
                }
            }
        }
        alerts.escalateDue();
    }

    private AlertService.Ctx ctx(Pole p) {
        Patient pt = p.bed == null ? null : patients.findByBedIdAndDischargedAtIsNull(p.bed.id).orElse(null);
        return new AlertService.Ctx(p.bed == null ? p.wardId : p.bed.room.wardId, pt, null, p.id, null);
    }
}
