package com.infuretro.server.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.infuretro.server.config.AppProperties;
import com.infuretro.server.domain.*;
import com.infuretro.server.repo.*;
import com.infuretro.server.web.*;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.function.Executable;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.server.ResponseStatusException;

class WardScopeTest {
    private final JwtAuthenticationToken auth = new JwtAuthenticationToken(Jwt.withTokenValue("test")
            .header("alg", "none").subject("nurse:5").claim("role", "HEAD").claim("ward", "3A").build());
    private final PatientRepo patients = mock(PatientRepo.class);
    private final InfusionRepo infusions = mock(InfusionRepo.class);
    private final NurseRepo nurses = mock(NurseRepo.class);
    private final PoleRepo poles = mock(PoleRepo.class);
    private final AlertRepo alerts = mock(AlertRepo.class);
    private final BedRepo beds = mock(BedRepo.class);

    private void hidden(Executable action) {
        assertEquals(HttpStatus.NOT_FOUND, assertThrows(ResponseStatusException.class, action).getStatusCode());
    }

    @Test void patientAndRelatedInfusionReadWriteRequestsStayInsideWard() {
        Patient patient = new Patient();
        patient.id = 1L; patient.bed = new Bed(); patient.bed.room = new Room(); patient.bed.room.wardId = "3B";
        when(patients.findById(1L)).thenReturn(Optional.of(patient));
        var patientApi = new PatientController(patients, beds, nurses, infusions, alerts, null, null, null, null);
        hidden(() -> patientApi.detail(1L, auth));
        hidden(() -> patientApi.discharge(1L, auth));
        hidden(() -> patientApi.update(1L, new PatientController.UpdateReq(null, null, "note", null, null), auth));
        assertNull(patient.note);
        assertNull(patient.dischargedAt);

        var iv = new Infusion(); iv.patient = patient; iv.status = Infusion.Status.RUNNING;
        when(infusions.findById(2L)).thenReturn(Optional.of(iv));
        var samples = mock(SampleRepo.class);
        var records = mock(RecordRepo.class);
        var svc = new InfusionService(infusions, patients, poles, records, nurses, null, null, null);
        var api = new InfusionController(svc, infusions, samples, records, nurses, null);
        hidden(() -> api.get(2L, auth));
        hidden(() -> api.records(2L, auth));
        hidden(() -> api.series(2L, 10, auth));
        hidden(() -> api.transition(2L, "pause", auth));
        hidden(() -> api.rate(2L, new InfusionController.RateReq(100), auth));
        hidden(() -> api.note(2L, new InfusionController.NoteReq("NOTE", "detail"), auth));
        assertEquals(Infusion.Status.RUNNING, iv.status);
        verifyNoInteractions(samples, records, alerts);
    }

    @Test void dischargeRefreshesThePreviousBedWithoutRebroadcastingPatient() {
        Patient patient = new Patient();
        patient.id = 1L; patient.bed = new Bed(); patient.bed.room = new Room(); patient.bed.room.wardId = "3A";
        Bed previous = patient.bed;
        when(patients.findById(1L)).thenReturn(Optional.of(patient));
        var bc = mock(Broadcaster.class);
        var api = new PatientController(patients, beds, nurses, infusions, alerts, null, bc, null, null);
        api.discharge(1L, auth);
        assertNull(patient.bed);
        assertNotNull(patient.dischargedAt);
        verify(bc).bed(previous);
        verifyNoMoreInteractions(bc);
    }

    @Test void deviceKeysCommandsAndBedBindingCheckBothSides() {
        Pole pole = new Pole(); pole.id = "IVP"; pole.wardId = "3B";
        when(poles.findById("IVP")).thenReturn(Optional.of(pole));
        var api = new PoleController(poles, beds, null, null, null, null, null);
        hidden(() -> api.issueKey("IVP", auth));
        hidden(() -> api.buzzer("IVP", new PoleController.BuzzerReq(true), auth));
        hidden(() -> api.tare("IVP", 1, auth));
        hidden(() -> api.bind("IVP", new PoleController.BindReq(null), auth));
        pole.wardId = "3A";
        var bed = new Bed(); bed.room = new Room(); bed.room.wardId = "3B";
        when(beds.findById(3L)).thenReturn(Optional.of(bed));
        hidden(() -> api.bind("IVP", new PoleController.BindReq(3L), auth));
        assertNull(pole.bed);
        verify(poles, never()).save(any());
    }

    @Test void alertsAndAssigneesMustBelongToSameWard() {
        Alert a = new Alert(); a.wardId = "3B";
        Nurse nurse = new Nurse(); nurse.id = 4L; nurse.wardId = "3B";
        when(alerts.findForUpdate(42)).thenReturn(Optional.of(a));
        when(nurses.findById(4L)).thenReturn(Optional.of(nurse));
        var service = new AlertService(alerts, null, nurses, null, null, null, mock(AppProperties.class), patients);
        var api = new AlertController(service, alerts, null);
        hidden(() -> api.ack(42, auth));
        hidden(() -> api.snooze(42, new AlertController.SnoozeReq(1), auth));
        a.wardId = "3A";
        hidden(() -> api.assign(42, new AlertController.AssignReq(4L), auth));
        assertEquals(Alert.Status.OPEN, a.status);
        assertNull(a.assignedNurseId);
        verify(alerts, never()).save(any());
    }
}
