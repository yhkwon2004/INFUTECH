package com.infuretro.server.service;

import static com.infuretro.server.web.Views.Color.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.infuretro.server.config.AppProperties;
import com.infuretro.server.domain.*;
import com.infuretro.server.repo.*;
import com.infuretro.server.web.NurseController;
import com.infuretro.server.web.Views.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;

class WardServiceTest {
    private final PatientRepo patients = mock(PatientRepo.class);
    private final PoleRepo poles = mock(PoleRepo.class);
    private final InfusionRepo infusions = mock(InfusionRepo.class);
    private final AlertRepo alerts = mock(AlertRepo.class);
    private final AppProperties props = mock(AppProperties.class);
    private final Pole pole = new Pole();
    private final Patient patient = new Patient();
    private WardService ward;
    private Infusion first;

    @BeforeEach void setUp() {
        when(props.alerts()).thenReturn(new AppProperties.Alerts(120, 300, 30, 15, 25, 120, 15));
        ward = new WardService(null, null, patients, poles, infusions, alerts, null, null, props);
        patient.id = 1L; patient.bed = new Bed(); patient.bed.id = 10L; patient.bed.room = new Room();
        pole.id = "IVP-01"; pole.bed = patient.bed; pole.online = true; pole.lastSeenAt = Instant.now();
        when(patients.findById(patient.id)).thenReturn(Optional.of(patient));
        when(poles.findByBedId(patient.bed.id)).thenReturn(Optional.of(pole));
        first = channel(1);
        when(infusions.findActiveByPatient(patient.id)).thenReturn(List.of(first));
    }

    private Infusion channel(int n) {
        Infusion i = new Infusion();
        i.id = (long) n; i.channel = n; i.poleId = pole.id; i.patient = patient;
        i.status = Infusion.Status.RUNNING; i.phase = i.fsm = "MONITOR";
        i.volumeMl = BigDecimal.valueOf(100); i.remainingMl = i.flowMlh = BigDecimal.valueOf(50);
        i.updatedAt = Instant.now(); i.etaAt = i.updatedAt.plusSeconds(3600);
        return i;
    }

    private HomeInfusion reading() {
        return ward.patientStatus(patient.id).infusions().getFirst();
    }

    @Test void mobileUsesMinimalFieldsAndWardOverviewMasksNames() {
        patient.name = "김하늘";
        patient.phone = "010-0000-0000";
        patient.sex = "F";
        patient.birthDate = java.time.LocalDate.of(1990, 1, 1);
        patient.nurse = new Nurse(); patient.nurse.name = "이간호"; patient.nurse.id = 3L;
        first.pNormal = 1f; first.pOcclusion = first.pFreeFlow = 0f;
        var mapper = new ObjectMapper().findAndRegisterModules();
        var mobile = mapper.valueToTree(ward.patientStatus(patient.id));
        assertEquals("김하늘", mobile.at("/patient/name").asText());
        assertEquals("이간호", mobile.at("/patient/nurseName").asText());
        for (String field : List.of("phone", "sex", "birthDate", "nurseId", "admittedAt", "note", "pinHash"))
            assertFalse(mobile.path("patient").has(field));
        assertFalse(mobile.at("/infusions/0").has("probs"));
        var bed = mapper.valueToTree(ward.bedView(patient.bed, patient, pole, List.of(first), List.of()));
        assertEquals("김*늘", bed.at("/patient/name").asText());
        assertFalse(bed.path("patient").has("phone"));
        assertTrue(bed.at("/infusions/0/probs").isArray());
    }

    @ParameterizedTest
    @CsvSource({"0, RED", "9.9, RED", "10, ORANGE", "29.9, ORANGE", "30, GREEN", "90, GREEN"})
    void preservesVolumeBoundaries(double remaining, Color expected) {
        first.remainingMl = BigDecimal.valueOf(remaining);
        HomeInfusion v = reading();
        assertEquals(expected, v.color());
        assertEquals(remaining, v.remainingPct(), 0.001);
        assertEquals(remaining == 0 ? null : first.etaAt, v.etaAt());
    }

    @ParameterizedTest
    @CsvSource({"PRESCRIBED, MONITOR", "PAUSED, MONITOR", "RUNNING, IDLE", "RUNNING, SETTLING", "RUNNING, CALIB"})
    void hidesUnavailableMeasurements(Infusion.Status status, String phase) {
        first.status = status; first.phase = phase;
        HomeInfusion v = reading();
        assertEquals(GRAY, v.color());
        assertEquals(-1, v.remainingPct());
        assertNull(v.remainingMl()); assertNull(v.flowMlh()); assertNull(v.etaAt());
    }

    @Test void healthyChannelDoesNotHideMissingReadingsOrAnUrgentChannel() {
        first.updatedAt = Instant.now().minusSeconds(31);
        Infusion second = channel(2);
        when(infusions.findActiveByPatient(patient.id)).thenReturn(List.of(first, second));
        PatientStatus status = ward.patientStatus(patient.id);
        assertTrue(status.deviceOnline());
        assertEquals(GRAY, status.color());
        assertNull(status.infusions().getFirst().remainingMl());
        assertEquals(GRAY, ward.bedView(patient.bed, patient, pole, List.of(first, second), List.of()).color());
        second.remainingMl = BigDecimal.valueOf(10);
        assertEquals(ORANGE, ward.patientStatus(patient.id).color());
        second.remainingMl = BigDecimal.ONE;
        assertEquals(RED, ward.patientStatus(patient.id).color());
    }

    @Test void emergencyOutranksOfflineAndOpenCall() {
        pole.lastSeenAt = Instant.now().minusSeconds(31);
        Alert a = new Alert(); a.id = 12L; a.type = Alert.Type.OCCLUSION; a.severity = a.type.severity; a.infusionId = first.id;
        Alert call = new Alert(); call.type = Alert.Type.NURSE_CALL; call.severity = call.type.severity;
        when(alerts.findByPatientIdOrderByCreatedAtDesc(patient.id)).thenReturn(List.of(call, a));
        PatientStatus status = ward.patientStatus(patient.id);
        assertFalse(status.deviceOnline()); assertEquals(RED, status.color());
        assertFalse(status.friendlyText().contains("호출"));
        assertEquals(RED, reading().color()); assertNull(reading().etaAt()); assertNull(reading().remainingMl());
        a.status = Alert.Status.ACKED;
        assertEquals(GRAY, reading().color());
    }

    @ParameterizedTest
    @CsvSource({"SUSPECT, GRAY", "ALARM, RED", "RECOVER, GRAY"})
    void withholdsEtaWhileFlowIsUncertain(String fsm, Color expected) {
        first.fsm = fsm;
        assertEquals(expected, reading().color());
        assertEquals(50, reading().remainingPct());
        assertNull(reading().etaAt());
    }

    @Test void rejectsExpiredEtaNonpositiveFlowAndMismatchedPole() {
        first.etaAt = Instant.now().minusSeconds(1);
        assertNull(reading().etaAt());
        first.etaAt = Instant.now().plusSeconds(30); first.flowMlh = BigDecimal.ZERO;
        assertNull(reading().etaAt()); assertEquals(GRAY, reading().color());
        first.flowMlh = BigDecimal.ONE; first.poleId = "IVP-02";
        assertNull(reading().remainingMl());
    }

    @Test void singleCnnLabelDoesNotDeclareAnEmergencyOrAPreciseEndTime() {
        first.label = "OCCLUSION";
        assertEquals(GRAY, reading().color());
        assertNull(reading().etaAt());
    }

    @Test void workloadUsesSameAvailabilityAndUrgencyAsBedView() {
        Nurse nurse = new Nurse(); nurse.id = 99L; nurse.role = Nurse.Role.NURSE;
        patient.nurse = nurse;
        var nurses = mock(NurseRepo.class);
        when(nurses.findByWardIdOrderByName("3A")).thenReturn(List.of(nurse));
        var views = mock(WardService.class);
        var controller = new NurseController(nurses, views);
        var auth = new JwtAuthenticationToken(Jwt.withTokenValue("test")
                .header("alg", "none").subject("nurse:99").claim("ward", "3A").build());
        when(views.overview("3A")).thenAnswer(call -> {
            var bed = ward.bedView(patient.bed, patient, pole, List.of(first), List.of());
            return new Overview("3A", null, null, List.of(bed), List.of(), false, Instant.now());
        });
        assertEquals(1, controller.workload(auth).getFirst().normal());
        first.etaAt = Instant.now().plusSeconds(600);
        assertEquals(1, controller.workload(auth).getFirst().within30());
        first.remainingMl = BigDecimal.ONE;
        assertEquals(1, controller.workload(auth).getFirst().urgent());
        first.updatedAt = Instant.now().minusSeconds(31);
        var unknown = controller.workload(auth).getFirst();
        assertEquals(1, unknown.patients());
        assertEquals(0, unknown.urgent() + unknown.within30() + unknown.normal());
        assertTrue(unknown.upcoming().isEmpty());
    }

    @Test void removedBagAndAbsentMeasurementsDoNotBecomeNewReadings() throws Exception {
        var ingest = new DeviceIngestService(poles, infusions, mock(SampleRepo.class), null, null,
                mock(Broadcaster.class), null, patients, null, props);
        when(poles.findForTelemetry(pole.id)).thenReturn(Optional.of(pole));
        when(infusions.findActive(pole.id, 1)).thenReturn(Optional.of(first));
        var mapper = new ObjectMapper();
        ingest.onTelemetry(pole.id, mapper.readTree("""
                {"ch":[{"i":1,"ph":"IDLE","rem":0,"flow":0,"eta":-1}]}
                """));
        assertNull(first.remainingMl); assertEquals(GRAY, reading().color());
        ingest.onTelemetry(pole.id, mapper.readTree("""
                {"ch":[{"i":1,"ph":"MONITOR","fsm":"MONITOR","eta":60}]}
                """));
        assertNull(first.remainingMl); assertNull(first.flowMlh); assertNull(reading().etaAt());
    }

    @Test void ruleSkipsStaleChannelEvenIfPoleIsOnline() {
        AlertService svc = mock(AlertService.class);
        RuleEngine engine = new RuleEngine(poles, infusions, patients, null, svc, null, props);
        when(infusions.findRunning()).thenReturn(List.of(first));
        when(poles.findById(pole.id)).thenReturn(Optional.of(pole));
        first.etaAt = Instant.now().plusSeconds(60);
        first.updatedAt = Instant.now().minusSeconds(31);
        engine.tick();
        verify(svc, never()).raise(any(), any(), any());
        first.updatedAt = Instant.now();
        engine.tick();
        verify(svc).raise(eq(Alert.Type.CHANGE_SOON), any(), any());
    }
}
