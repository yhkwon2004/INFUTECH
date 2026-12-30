package com.infuretro.server.domain;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "alert")
public class Alert {
    public enum Severity { EMERGENCY, WARNING, INFO }
    public enum Status { OPEN, ACKED, RESOLVED }
    public enum Type {
        FREE_FLOW(Severity.EMERGENCY, "급속 주입 의심 — 줄 분리·클램프 풀림 확인"),
        OCCLUSION(Severity.EMERGENCY, "폐색 의심 — 라인 꺾임·막힘 확인"),
        BACKFLOW(Severity.EMERGENCY, "역류·외력 의심 — 무게가 도로 늘어남, 수액백 높이·라인 당김 확인"),
        POLE_FALL(Severity.EMERGENCY, "폴대 전도 의심 — 환자·폴대 확인"),
        EMPTY(Severity.EMERGENCY, "수액 소진 — 즉시 교체·중단"),
        NURSE_CALL(Severity.WARNING, "환자 호출"),
        LOW(Severity.WARNING, "잔량 부족 (50 mL 이하) — 교체 준비"),
        CHANGE_SOON(Severity.WARNING, "곧 투여 종료 — 교체 준비"),
        RATE_DEVIATION(Severity.WARNING, "처방 대비 투여 속도 불일치"),
        DEVICE_OFFLINE(Severity.WARNING, "폴대 연결 끊김 — 감시 중단"),
        BATTERY_LOW(Severity.WARNING, "폴대 배터리 부족"),
        SENSOR_FAULT(Severity.WARNING, "로드셀 센서 이상 — 감시 중단, 장치 점검"),
        RECOVERED(Severity.INFO, "유속 정상 회복"),
        BAG_CHANGED(Severity.INFO, "수액백 교체 감지"),
        COMPLETED(Severity.INFO, "투여 완료");

        public final Severity severity; public final String text;
        Type(Severity s, String t) { severity = s; text = t; }
    }

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    @Column(name = "ward_id") public String wardId;
    @Column(name = "patient_id") public Long patientId;
    @Column(name = "infusion_id") public Long infusionId;
    @Column(name = "pole_id") public String poleId;
    public Integer channel;
    @Enumerated(EnumType.STRING) public Type type;
    @Enumerated(EnumType.STRING) public Severity severity;
    @Enumerated(EnumType.STRING) public Status status = Status.OPEN;
    public String message;
    @Column(name = "device_event_id") public String deviceEventId;
    @Column(name = "p_free_flow") public Float pFreeFlow;
    @Column(name = "p_occlusion") public Float pOcclusion;
    @Column(name = "server_label") public String serverLabel;
    public String pattern;
    @Column(name = "created_at") public Instant createdAt = Instant.now();
    @Column(name = "updated_at") public Instant updatedAt = Instant.now();
    public int occurrences = 1;
    @Column(name = "assigned_nurse_id") public Long assignedNurseId;
    @Column(name = "escalation_level") public int escalationLevel;
    @Column(name = "next_notify_at") public Instant nextNotifyAt;
    @Column(name = "snoozed_until") public Instant snoozedUntil;
    @Column(name = "acked_by") public Long ackedBy;
    @Column(name = "acked_at") public Instant ackedAt;
    @Column(name = "resolved_at") public Instant resolvedAt;
}
