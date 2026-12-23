package com.infuretro.server.web;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/** API · WebSocket 응답 모양. 화면에 필요한 값만 담는다. */
public final class Views {
    private Views() {}

    /** 침상 색: GREEN ≥30 %, ORANGE 10–30 %, RED <10 % 또는 응급 알림, GRAY 오프라인/데이터 없음, EMPTY 빈 침상 */
    public enum Color { GREEN, ORANGE, RED, GRAY, EMPTY }

    public record PatientView(long id, String name, String maskedName, LocalDate birthDate, String sex,
                              Long nurseId, String nurseName, String bedLabel, Instant admittedAt) {}

    public record PoleView(String id, boolean online, Instant lastSeenAt, Integer batteryPct, Boolean charging,
                           Boolean usbPower, Integer rssi, String fw) {}

    public record InfusionView(long id, int channel, String drugName, double volumeMl, Double rxRateMlh, int dripSet,
                               String status, Instant startedAt, Double remainingMl, double remainingPct, Double flowMlh,
                               Instant etaAt, String phase, String fsm, String label, float[] probs, Color color,
                               Instant updatedAt) {}

    public record AlertView(long id, String type, String severity, String status, String message, Long patientId,
                            String patientName, String bedLabel, Long infusionId, Integer channel, String poleId,
                            Float pFreeFlow, Float pOcclusion, String serverLabel, String pattern, Instant createdAt,
                            Instant updatedAt, int occurrences, Long assignedNurseId, String assignedNurseName,
                            int escalationLevel, Instant ackedAt, String ackedByName, Instant snoozedUntil) {}

    public record BedView(long bedId, String label, String room, int position, PatientView patient, PoleView pole,
                          List<InfusionView> infusions, Color color, String statusText, List<AlertView> openAlerts) {}

    public record Counts(int total, int normal, int warning, int emergency, int offline, int empty, int occupancyPct) {}

    public record Overview(String wardId, String wardName, Counts counts, List<BedView> beds, List<AlertView> openAlerts,
                           boolean mqttConnected, Instant serverTime) {}

    public record SamplePoint(Instant ts, Float weightG, Float flowMlh, Float remainingMl, String label, Float pFreeFlow,
                              Float pOcclusion) {}

    public record RecordView(long id, Instant ts, String kind, String detail, String nurseName) {}

    public record NurseView(long id, String name, String role, boolean onDuty) {}

    public record Workload(long nurseId, String name, String role, int patients, int urgent, int within30, int normal,
                           int openAlerts, List<String> upcoming) {}

    /** 환자 전용 REST와 STOMP가 공유하는 허용 목록. 병동 응답에 필드가 추가되어도 노출하지 않는다. */
    public record HomePatient(long id, String name, String bedLabel, String nurseName) {}

    public record HomeInfusion(long id, int channel, String drugName, double volumeMl, Double rxRateMlh,
                               String status, Double remainingMl, double remainingPct, Double flowMlh,
                               Instant etaAt, String phase, String fsm, String label, Color color, Instant updatedAt) {
        public static HomeInfusion of(InfusionView i) {
            return new HomeInfusion(i.id, i.channel, i.drugName, i.volumeMl, i.rxRateMlh, i.status,
                    i.remainingMl, i.remainingPct, i.flowMlh, i.etaAt, i.phase, i.fsm, i.label, i.color, i.updatedAt);
        }
    }

    public record PatientStatus(HomePatient patient, List<HomeInfusion> infusions, Color color, String friendlyText,
                                boolean deviceOnline, Instant serverTime) {}
}
