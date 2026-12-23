package com.infuretro.server.service;

import com.infuretro.server.domain.Alert;
import com.infuretro.server.domain.Bed;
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

    /** 이동·퇴원·폴대 해제 후에도 이전 침상을 갱신해서 화면에 개인정보가 남지 않게 한다. */
    public void bed(Bed bed) {
        Views.BedView b = views.bedViewForBed(bed);
        ws.convertAndSend("/topic/ward/" + bed.room.wardId, Map.of("type", "bed", "bed", b));
        if (b.patient() != null) patient(b.patient().id());
    }

    public void bedOfPole(String poleId) {
        poles.findById(poleId).filter(p -> p.bed != null).ifPresent(p -> bed(p.bed));
    }

    public void bedOfPatient(Long patientId) {
        if (patientId == null) return;
        patients.findById(patientId).filter(p -> p.dischargedAt == null && p.bed != null).ifPresent(p -> bed(p.bed));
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
