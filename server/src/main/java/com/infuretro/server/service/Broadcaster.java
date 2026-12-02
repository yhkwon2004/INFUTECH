package com.infuretro.server.service;

import com.infuretro.server.domain.Alert;
import com.infuretro.server.repo.PatientRepo;
import com.infuretro.server.repo.PoleRepo;
import com.infuretro.server.web.Views;
import java.util.Map;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;

/** STOMP 방송. 웹: /topic/ward/{ward} (침상), /topic/alerts/{ward} (알림) · 앱: /topic/patient/{id} */
@Component
public class Broadcaster {
    private final SimpMessagingTemplate ws; private final WardService views; private final PatientRepo patients;
    private final PoleRepo poles;

    public Broadcaster(SimpMessagingTemplate ws, WardService views, PatientRepo patients, PoleRepo poles) {
        this.ws = ws; this.views = views; this.patients = patients; this.poles = poles;
    }

    public void bedOfPole(String poleId) {
        poles.findById(poleId).filter(p -> p.bed != null).ifPresent(pole -> {
            Views.BedView b = views.bedViewForBed(pole.bed);
            ws.convertAndSend("/topic/ward/" + pole.bed.room.wardId, Map.of("type", "bed", "bed", b));
            if (b.patient() != null) patient(b.patient().id());
        });
    }

    public void bedOfPatient(Long patientId) {
        if (patientId == null) return;
        patients.findById(patientId).filter(p -> p.bed != null).ifPresent(p -> {
            Views.BedView b = views.bedViewForBed(p.bed);
            ws.convertAndSend("/topic/ward/" + p.bed.room.wardId, Map.of("type", "bed", "bed", b));
            patient(p.id);
        });
    }

    public void alert(Alert a, String event) {
        if (a.wardId == null) return;
        ws.convertAndSend("/topic/alerts/" + a.wardId, Map.of("type", event, "alert", views.alertView(a)));
        bedOfPatient(a.patientId);
    }

    public void patient(long patientId) {
        ws.convertAndSend("/topic/patient/" + patientId, Map.of("type", "status", "status", views.patientStatus(patientId)));
    }
}
