package com.infuretro.server.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import com.infuretro.server.config.AppProperties;
import com.infuretro.server.domain.*;
import com.infuretro.server.repo.*;
import com.infuretro.server.web.MeController;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.web.server.ResponseStatusException;

class NurseCallTest {
    private final AlertRepo alerts = mock(AlertRepo.class);
    private final PatientRepo patients = mock(PatientRepo.class);
    private final PoleRepo poles = mock(PoleRepo.class);
    private final Patient patient = new Patient();
    private final Authentication auth = new JwtAuthenticationToken(Jwt.withTokenValue("test")
            .header("alg", "none").subject("patient:42").claim("ward", "old").build());
    private MeController controller;
    private AlertService service;

    @BeforeEach void setUp() {
        service = new AlertService(alerts, null, mock(NurseRepo.class), mock(Broadcaster.class),
                mock(PushService.class), null, mock(AppProperties.class), patients);
        controller = new MeController(null, patients, alerts, service, poles, null);
        patient.id = 42L; patient.bed = new Bed(); patient.bed.id = 9L;
        patient.bed.room = new Room(); patient.bed.room.wardId = "3A";
        when(patients.findById(patient.id)).thenReturn(Optional.of(patient));
        when(patients.findForNurseCall(patient.id)).thenReturn(Optional.of(patient));
    }

    @Test void callWithoutPoleIsScopedToCurrentPatientAndWard() {
        when(alerts.save(any(Alert.class))).thenAnswer(invocation -> {
            Alert call = invocation.getArgument(0);
            assertEquals(patient.id, call.patientId);
            assertEquals("3A", call.wardId);
            assertNull(call.poleId);
            call.id = 100L;
            return call;
        });
        var response = controller.call(auth);
        assertEquals(100L, response.get("alertId"));
        assertFalse(response.get("message").toString().contains("방문"));
        var order = inOrder(patients, alerts);
        order.verify(patients).findForNurseCall(patient.id);
        order.verify(alerts).findFirstByPatientIdAndWardIdAndTypeAndStatusOrderByCreatedAtDesc(
                42L, "3A", Alert.Type.NURSE_CALL, Alert.Status.OPEN);
        verify(alerts, never()).findOpen(any(), any(), any());
    }

    @Test void buttonWaitsForPatientBeforeCheckingRetransmissionAndOpenCalls() {
        var ctx = new AlertService.Ctx("3A", patient, null, "IVP-01", null);
        service.raise(Alert.Type.NURSE_CALL, ctx, new AlertService.Extra("button", null, null, null, null, null));
        var order = inOrder(patients, alerts);
        order.verify(patients).findForNurseCall(patient.id);
        order.verify(alerts).existsByDeviceEventId("button");
        order.verify(alerts).findFirstByPatientIdAndWardIdAndTypeAndStatusOrderByCreatedAtDesc(
                42L, "3A", Alert.Type.NURSE_CALL, Alert.Status.OPEN);
        order.verify(alerts).save(any(Alert.class));
    }

    @Test void acknowledgementLocksCallAndPreservesFirstResponder() {
        Alert call = notice(100, Alert.Type.NURSE_CALL);
        when(alerts.findForUpdate(100L)).thenReturn(Optional.of(call));
        call.wardId = "3A";
        service.ack(100L, 10L, "3A");
        service.ack(100L, 11L, "3A");
        assertEquals(Alert.Status.ACKED, call.status);
        assertEquals(10L, call.ackedBy);
        verify(alerts, times(2)).findForUpdate(100L);
        verify(alerts).save(call);
    }

    @Test void repeatedCallKeepsSameAlertEvenAfterPoleAssignment() {
        Alert call = new Alert();
        call.id = 100L; call.patientId = patient.id; call.type = Alert.Type.NURSE_CALL; call.wardId = "3A";
        when(alerts.findFirstByPatientIdAndWardIdAndTypeAndStatusOrderByCreatedAtDesc(
                42L, "3A", Alert.Type.NURSE_CALL, Alert.Status.OPEN)).thenReturn(Optional.of(call));
        Pole pole = new Pole(); pole.id = "IVP-01";
        when(poles.findByBedId(patient.bed.id)).thenReturn(Optional.of(pole));
        assertEquals(100L, controller.call(auth).get("alertId"));
        assertEquals(2, call.occurrences);
        assertEquals(pole.id, call.poleId);
        verify(alerts).save(call);
    }

    @Test void tokenFromPreviousAdmissionCannotSendAnUnroutableCall() {
        // 퇴원한 환자의 토큰은 /me 전체에서 거절된다 (401) — 침상이 없는 입원 환자의 호출은 409
        patient.dischargedAt = Instant.now();
        assertEquals(HttpStatus.UNAUTHORIZED, assertThrows(ResponseStatusException.class, () -> controller.call(auth)).getStatusCode());
        patient.dischargedAt = null; patient.bed = null;
        assertEquals(HttpStatus.CONFLICT, assertThrows(ResponseStatusException.class, () -> controller.call(auth)).getStatusCode());
        verifyNoInteractions(alerts);
    }

    private Alert notice(long id, Alert.Type type) {
        Alert entry = new Alert();
        entry.id = id; entry.type = type; entry.patientId = patient.id;
        entry.createdAt = Instant.ofEpochSecond(id);
        return entry;
    }

    @ParameterizedTest
    @EnumSource(Alert.Status.class)
    void latestCallRemainsVisibleAfterThirtyNewerNotices(Alert.Status status) {
        var history = new ArrayList<Alert>();
        history.add(notice(42, Alert.Type.DEVICE_OFFLINE));
        history.add(notice(41, Alert.Type.BATTERY_LOW));
        for (int i = 40; i > 5; i--) history.add(notice(i, Alert.Type.LOW));
        var latestCall = notice(5, Alert.Type.NURSE_CALL);
        latestCall.status = status;
        history.add(latestCall);
        history.add(notice(4, Alert.Type.NURSE_CALL));
        when(alerts.findByPatientIdOrderByCreatedAtDesc(patient.id)).thenReturn(history);

        var result = controller.alerts(auth);
        assertEquals(30, result.size());
        for (int i = 0; i < 29; i++) assertEquals(40L - i, result.get(i).get("id"));
        assertEquals(5L, result.getLast().get("id"));
        assertEquals(status.name(), result.getLast().get("status"));
    }

    @Test void recentNoticesStayInOrderWithOrWithoutACallInThePage() {
        var history = new ArrayList<Alert>();
        for (int i = 32; i > 0; i--) history.add(notice(i, Alert.Type.LOW));
        when(alerts.findByPatientIdOrderByCreatedAtDesc(patient.id)).thenReturn(history);
        assertEquals(3L, controller.alerts(auth).getLast().get("id"));

        history.get(2).type = Alert.Type.NURSE_CALL;
        history.getLast().type = Alert.Type.NURSE_CALL;
        var result = controller.alerts(auth);
        assertEquals(30, result.size());
        for (int i = 0; i < 30; i++) assertEquals(32L - i, result.get(i).get("id"));
    }
}
