package com.infuretro.server.web;

import com.infuretro.server.config.CurrentUser;
import com.infuretro.server.config.WardScope;
import com.infuretro.server.domain.Pole;
import com.infuretro.server.mqtt.MqttGateway;
import com.infuretro.server.repo.BedRepo;
import com.infuretro.server.repo.PoleRepo;
import com.infuretro.server.service.Broadcaster;
import com.infuretro.server.service.DeviceKeyService;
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
    private final MqttGateway mqtt; private final Broadcaster bc; private final DeviceKeyService keys;

    public PoleController(PoleRepo poles, BedRepo beds, WardService ward, InfusionService infusions, MqttGateway mqtt, Broadcaster bc,
                          DeviceKeyService keys) {
        this.poles = poles; this.beds = beds; this.ward = ward; this.infusions = infusions; this.mqtt = mqtt; this.bc = bc; this.keys = keys;
    }

    public record BindReq(Long bedId) {}
    public record CreateReq(String id) {}

    private Pole ownPole(String id, Authentication a) {
        return WardScope.pole(CurrentUser.of(a).wardId(), poles.findById(id).orElseThrow());
    }

    private static void head(Authentication a) {
        if (!CurrentUser.of(a).isHead()) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "수간호사(관리자)만 할 수 있습니다");
    }

    /** 새 폴대 등록 (관리자). 보드의 폴대 ID와 같아야 한다. */
    @PostMapping
    @Transactional
    public Views.PoleView create(@RequestBody CreateReq r, Authentication a) {
        head(a);
        String id = r.id() == null ? "" : r.id().trim().toUpperCase();
        if (!id.matches("[A-Z0-9-]{3,32}")) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "폴대 ID는 영문 대문자 · 숫자 · '-' 3~32자");
        if (poles.existsById(id)) throw new ResponseStatusException(HttpStatus.CONFLICT, "이미 있는 폴대 ID");
        Pole p = new Pole(); p.id = id; p.wardId = CurrentUser.of(a).wardId();
        poles.save(p);
        return ward.poleView(p);
    }

    /** 장치 키 발급 · 재발급 (관리자). 원문은 이 응답에서 한 번만 보이고, 재발급하면 이전 키는 즉시 무효. */
    @PostMapping("/{id}/key")
    public Map<String, Object> issueKey(@PathVariable String id, Authentication a) {
        head(a);
        Pole p = ownPole(id, a);
        String key = keys.issue(p);
        return Map.of("poleId", p.id, "key", key, "issuedAt", p.keyIssuedAt);
    }
    public record BuzzerReq(boolean on) {}

    @GetMapping
    public List<Map<String, Object>> list(Authentication a) {
        return poles.findByWardIdOrderById(CurrentUser.of(a).wardId()).stream().map(p -> Map.<String, Object>of(
                "pole", ward.poleView(p), "bed", p.bed == null ? "" : p.bed.label,
                "keyIssuedAt", p.keyIssuedAt == null ? "" : p.keyIssuedAt.toString())).toList();
    }

    /** 폴대를 침상에 연결/해제 (bedId=null → 해제) */
    @PostMapping("/{id}/bind")
    @Transactional
    public Views.PoleView bind(@PathVariable String id, @RequestBody BindReq r, Authentication a) {
        Pole p = ownPole(id, a);
        var previous = p.bed;
        if (r.bedId() != null) {
            var bed = WardScope.bed(p.wardId, beds.findById(r.bedId()).orElseThrow());
            poles.findByBedId(r.bedId()).filter(o -> !o.id.equals(id)).ifPresent(o -> {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "이미 " + o.id + " 가 연결된 침상");
            });
            p.bed = bed;
        } else p.bed = null;
        poles.save(p);
        if (previous != null && (p.bed == null || !previous.id.equals(p.bed.id))) bc.bed(previous);
        bc.bedOfPole(id);
        return ward.poleView(p);
    }

    @PostMapping("/{id}/channels/{ch}/tare")
    public Map<String, Object> tare(@PathVariable String id, @PathVariable int ch, Authentication a) {
        ownPole(id, a);
        if (ch < 1 || ch > 4) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "채널 1~4");
        infusions.tare(id, ch);
        return Map.of("sent", true);
    }

    @PostMapping("/{id}/buzzer")
    public Map<String, Object> buzzer(@PathVariable String id, @RequestBody BuzzerReq r, Authentication a) {
        ownPole(id, a);
        return Map.of("sent", mqtt.command(id, Map.of("type", "buzzer", "on", r.on())));
    }
}
