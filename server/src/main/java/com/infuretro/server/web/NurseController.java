package com.infuretro.server.web;

import com.infuretro.server.config.CurrentUser;
import com.infuretro.server.domain.Alert;
import com.infuretro.server.domain.Infusion;
import com.infuretro.server.domain.Nurse;
import com.infuretro.server.domain.Patient;
import com.infuretro.server.repo.*;
import java.time.Duration;
import java.time.Instant;
import java.util.*;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/nurses")
public class NurseController {
    private final NurseRepo nurses; private final PatientRepo patients; private final InfusionRepo infusions; private final AlertRepo alerts;

    public NurseController(NurseRepo nurses, PatientRepo patients, InfusionRepo infusions, AlertRepo alerts) {
        this.nurses = nurses; this.patients = patients; this.infusions = infusions; this.alerts = alerts;
    }

    @GetMapping
    public List<Views.NurseView> list(Authentication a) {
        return nurses.findByWardIdOrderByName(CurrentUser.of(a).wardId()).stream()
                .map(n -> new Views.NurseView(n.id, n.employeeNo, n.name, n.role.name(), n.onDuty)).toList();
    }

    /** 간호사별 업무량: 담당 환자 · 긴급(잔량<10% 또는 응급) · 30분 내 교체 · 미확인 알림 · 다가오는 교체 */
    @GetMapping("/workload")
    public List<Views.Workload> workload(Authentication a) {
        String w = CurrentUser.of(a).wardId();
        List<Patient> ps = patients.findActiveInWard(w);
        Map<Long, List<Infusion>> inf = new HashMap<>();
        infusions.findActiveByPatients(ps.stream().map(p -> p.id).toList()).forEach(i -> inf.computeIfAbsent(i.patient.id, k -> new ArrayList<>()).add(i));
        List<Alert> open = alerts.findOpenInWard(w);
        Instant soon = Instant.now().plus(Duration.ofMinutes(30));
        List<Views.Workload> out = new ArrayList<>();
        for (Nurse n : nurses.findByWardIdOrderByName(w)) {
            int pc = 0, urgent = 0, within = 0, normal = 0;
            List<String> upcoming = new ArrayList<>();
            for (Patient p : ps) {
                if (p.nurse == null || !p.nurse.id.equals(n.id)) continue;
                pc++;
                boolean u = open.stream().anyMatch(x -> Objects.equals(x.patientId, p.id) && x.severity == Alert.Severity.EMERGENCY);
                boolean s = false;
                for (Infusion i : inf.getOrDefault(p.id, List.of())) {
                    if (i.status == Infusion.Status.RUNNING && i.remainingPct() < 10) u = true;
                    if (i.etaAt != null && i.etaAt.isBefore(soon)) {
                        s = true;
                        upcoming.add((p.bed == null ? "" : p.bed.label) + " " + p.maskedName() + " · " + i.drugName);
                    }
                }
                if (u) urgent++; else if (s) within++; else normal++;
            }
            int oa = (int) open.stream().filter(x -> x.assignedNurseId != null && x.assignedNurseId.equals(n.id)).count();
            out.add(new Views.Workload(n.id, n.name, n.role.name(), pc, urgent, within, normal, oa, upcoming));
        }
        return out;
    }
}
