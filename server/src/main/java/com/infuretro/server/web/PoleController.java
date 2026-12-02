package com.infuretro.server.web;

import com.infuretro.server.config.CurrentUser;
import com.infuretro.server.domain.Pole;
import com.infuretro.server.mqtt.MqttGateway;
import com.infuretro.server.repo.BedRepo;
import com.infuretro.server.repo.PoleRepo;
import com.infuretro.server.service.Broadcaster;
import com.infuretro.server.service.InfusionService;
import com.infuretro.server.service.WardService;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/v1/poles")
public class PoleController {
    private final PoleRepo poles; private final BedRepo beds; private final WardService ward; private final InfusionService infusions;
    private final MqttGateway mqtt; private final Broadcaster bc;

    public PoleController(PoleRepo poles, BedRepo beds, WardService ward, InfusionService infusions, MqttGateway mqtt, Broadcaster bc) {
        this.poles = poles; this.beds = beds; this.ward = ward; this.infusions = infusions; this.mqtt = mqtt; this.bc = bc;
    }

    public record BindReq(Long bedId) {}
    public record BuzzerReq(boolean on) {}

    @GetMapping
    public List<Map<String, Object>> list(Authentication a) {
        return poles.findByWardIdOrderById(CurrentUser.of(a).wardId()).stream().map(p -> Map.<String, Object>of(
                "pole", ward.poleView(p), "bed", p.bed == null ? "" : p.bed.label)).toList();
    }

    /** 폴대를 침상에 연결/해제 (bedId=null → 해제) */
    @PostMapping("/{id}/bind")
    @Transactional
    public Views.PoleView bind(@PathVariable String id, @RequestBody BindReq r, Authentication a) {
        Pole p = poles.findById(id).orElseThrow();
        if (r.bedId() != null) {
            poles.findByBedId(r.bedId()).filter(o -> !o.id.equals(id)).ifPresent(o -> {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "이미 " + o.id + " 가 연결된 침상");
            });
            p.bed = beds.findById(r.bedId()).orElseThrow();
        } else p.bed = null;
        p.wardId = CurrentUser.of(a).wardId();
        poles.save(p);
        bc.bedOfPole(id);
        return ward.poleView(p);
    }

    @PostMapping("/{id}/channels/{ch}/tare")
    public Map<String, Object> tare(@PathVariable String id, @PathVariable int ch) {
        if (ch < 1 || ch > 4) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "채널 1~4");
        infusions.tare(id, ch);
        return Map.of("sent", true);
    }

    @PostMapping("/{id}/buzzer")
    public Map<String, Object> buzzer(@PathVariable String id, @RequestBody BuzzerReq r) {
        return Map.of("sent", mqtt.command(id, Map.of("type", "buzzer", "on", r.on())));
    }
}
