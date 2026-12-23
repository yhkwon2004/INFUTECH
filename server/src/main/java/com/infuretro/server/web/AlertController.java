package com.infuretro.server.web;

import com.infuretro.server.config.CurrentUser;
import com.infuretro.server.repo.AlertRepo;
import com.infuretro.server.service.AlertService;
import com.infuretro.server.service.WardService;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/v1/alerts")
public class AlertController {
    private final AlertService svc; private final AlertRepo alerts; private final WardService ward;

    public AlertController(AlertService svc, AlertRepo alerts, WardService ward) { this.svc = svc; this.alerts = alerts; this.ward = ward; }

    public record AssignReq(Long nurseId) {}
    public record SnoozeReq(int minutes) {}

    /** open=true: 미해결만, 아니면 최근 N시간 이력 */
    @GetMapping
    public List<Views.AlertView> list(Authentication a, @RequestParam(defaultValue = "true") boolean open,
                                      @RequestParam(defaultValue = "24") int hours) {
        String w = CurrentUser.of(a).wardId();
        var list = open ? alerts.findOpenInWard(w) : alerts.findSince(w, Instant.now().minus(Duration.ofHours(Math.min(hours, 24 * 14))));
        return list.stream().map(ward::alertView).toList();
    }

    @PostMapping("/{id}/ack")
    public Views.AlertView ack(@PathVariable long id, Authentication a) {
        CurrentUser u = CurrentUser.of(a);
        return ward.alertView(svc.ack(id, u.id(), u.wardId()));
    }

    @PostMapping("/{id}/assign")
    public Views.AlertView assign(@PathVariable long id, @RequestBody(required = false) AssignReq r, Authentication a) {
        long nurse = r == null || r.nurseId() == null ? CurrentUser.of(a).id() : r.nurseId();
        return ward.alertView(svc.assign(id, nurse, CurrentUser.of(a).wardId()));
    }

    @PostMapping("/{id}/snooze")
    public Views.AlertView snooze(@PathVariable long id, @RequestBody SnoozeReq r, Authentication a) {
        if (r.minutes() < 1 || r.minutes() > 30) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "1~30분");
        return ward.alertView(svc.snooze(id, r.minutes(), CurrentUser.of(a).wardId()));
    }

    /** 처치 중 일괄 무음 (응급 알림은 무음 대상에서 제외 — AlertService.muteAll) */
    @PostMapping("/mute-all")
    public Map<String, Integer> muteAll(@RequestBody SnoozeReq r, Authentication a) {
        if (r.minutes() < 1 || r.minutes() > 10) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "1~10분");
        return Map.of("muted", svc.muteAll(CurrentUser.of(a).wardId(), r.minutes()));
    }
}
