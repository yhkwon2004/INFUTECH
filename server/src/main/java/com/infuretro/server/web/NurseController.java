package com.infuretro.server.web;

import com.infuretro.server.config.CurrentUser;
import com.infuretro.server.domain.Nurse;
import com.infuretro.server.repo.NurseRepo;
import com.infuretro.server.service.WardService;
import java.time.Duration;
import java.time.Instant;
import java.util.*;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/nurses")
public class NurseController {
    private final NurseRepo nurses;
    private final WardService ward;

    public NurseController(NurseRepo nurses, WardService ward) {
        this.nurses = nurses; this.ward = ward;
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
        // 병동 화면과 동일한 채널 상태 및 종료 예상만 집계한다.
        Views.Overview snapshot = ward.overview(w);
        Instant soon = snapshot.serverTime().plus(Duration.ofMinutes(30));
        List<Views.Workload> out = new ArrayList<>();
        for (Nurse n : nurses.findByWardIdOrderByName(w)) {
            int pc = 0, urgent = 0, within = 0, normal = 0;
            List<String> upcoming = new ArrayList<>();
            for (Views.BedView bed : snapshot.beds()) {
                if (bed.patient() == null || !n.id.equals(bed.patient().nurseId())) continue;
                pc++;
                boolean dueSoon = false;
                for (Views.InfusionView i : bed.infusions()) {
                    if (i.etaAt() != null && i.etaAt().isAfter(snapshot.serverTime()) && i.etaAt().isBefore(soon)) {
                        dueSoon = true;
                        upcoming.add(bed.label() + " " + bed.patient().maskedName() + " · " + i.drugName());
                    }
                }
                if (bed.color() == Views.Color.RED) urgent++;
                else if (dueSoon) within++;
                else if (bed.color() == Views.Color.GREEN) normal++;
            }
            int oa = (int) snapshot.openAlerts().stream().filter(x -> n.id.equals(x.assignedNurseId())).count();
            out.add(new Views.Workload(n.id, n.name, n.role.name(), pc, urgent, within, normal, oa, upcoming));
        }
        return out;
    }
}
