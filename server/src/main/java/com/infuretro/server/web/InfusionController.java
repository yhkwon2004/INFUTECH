package com.infuretro.server.web;

import com.infuretro.server.config.CurrentUser;
import com.infuretro.server.config.WardScope;
import com.infuretro.server.domain.Infusion;
import com.infuretro.server.domain.Nurse;
import com.infuretro.server.repo.*;
import com.infuretro.server.service.InfusionService;
import com.infuretro.server.service.WardService;
import jakarta.validation.constraints.NotBlank;
import java.time.Duration;
import java.time.Instant;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/infusions")
public class InfusionController {
    private final InfusionService svc; private final InfusionRepo infusions; private final SampleRepo samples;
    private final RecordRepo records; private final NurseRepo nurses; private final WardService ward;

    public InfusionController(InfusionService svc, InfusionRepo infusions, SampleRepo samples, RecordRepo records,
                              NurseRepo nurses, WardService ward) {
        this.svc = svc; this.infusions = infusions; this.samples = samples; this.records = records; this.nurses = nurses; this.ward = ward;
    }

    public record RateReq(double rxRateMlh) {}
    public record NoteReq(@NotBlank String kind, String text) {}

    private Infusion ownInfusion(long id, Authentication a) {
        return WardScope.infusion(CurrentUser.of(a).wardId(), infusions.findById(id).orElseThrow());
    }
    private Views.InfusionView view(Infusion i) { return ward.infusionView(i); }

    @GetMapping("/{id}")
    public Views.InfusionView get(@PathVariable long id, Authentication a) { return view(ownInfusion(id, a)); }

    @PostMapping
    public Views.InfusionView prescribe(@RequestBody InfusionService.PrescribeReq r, Authentication a) {
        CurrentUser u = CurrentUser.of(a);
        return view(svc.prescribe(r, u.id(), u.wardId()));
    }

    /** action: start / pause / resume / stop / complete */
    @PostMapping("/{id}/{action:start|pause|resume|stop|complete}")
    public Views.InfusionView transition(@PathVariable long id, @PathVariable String action, Authentication a) {
        CurrentUser u = CurrentUser.of(a);
        return view(svc.transition(id, action, u.id(), u.wardId()));
    }

    @PostMapping("/{id}/rate")
    public Views.InfusionView rate(@PathVariable long id, @RequestBody RateReq r, Authentication a) {
        CurrentUser u = CurrentUser.of(a);
        return view(svc.changeRate(id, r.rxRateMlh(), u.id(), u.wardId()));
    }

    @PostMapping("/{id}/notes")
    public Views.RecordView note(@PathVariable long id, @RequestBody NoteReq r, Authentication a) {
        CurrentUser u = CurrentUser.of(a);
        var rec = svc.note(id, r.kind(), r.text(), u.id(), u.wardId());
        return new Views.RecordView(rec.id, rec.ts, rec.kind, rec.detail, u.name());
    }

    /** 그래프용 시계열 (기본 최근 2시간, 10초 간격 저장분) */
    @GetMapping("/{id}/series")
    public List<Views.SamplePoint> series(@PathVariable long id, @RequestParam(defaultValue = "120") int minutes, Authentication a) {
        ownInfusion(id, a);
        Instant after = Instant.now().minus(Duration.ofMinutes(Math.min(minutes, 24 * 60)));
        return samples.findByInfusionIdAndTsAfterOrderByTsAsc(id, after).stream()
                .map(s -> new Views.SamplePoint(s.ts, s.weightG, s.flowMlh, s.remainingMl, s.label, s.pFreeFlow, s.pOcclusion))
                .toList();
    }

    @GetMapping("/{id}/records")
    public List<Views.RecordView> records(@PathVariable long id, Authentication a) {
        ownInfusion(id, a);
        Map<Long, String> names = nurses.findByWardIdOrderByName(CurrentUser.of(a).wardId()).stream().collect(Collectors.toMap(n -> n.id, n -> n.name, (x, y) -> x));
        return records.findByInfusionIdOrderByTsAsc(id).stream()
                .map(r -> new Views.RecordView(r.id, r.ts, r.kind, r.detail, r.nurseId == null ? null : names.get(r.nurseId)))
                .toList();
    }
}
