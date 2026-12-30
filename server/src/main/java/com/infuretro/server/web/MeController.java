package com.infuretro.server.web;

import com.infuretro.server.config.CurrentUser;
import com.infuretro.server.domain.Alert;
import com.infuretro.server.domain.DeviceToken;
import com.infuretro.server.domain.Patient;
import com.infuretro.server.repo.AlertRepo;
import com.infuretro.server.repo.DeviceTokenRepo;
import com.infuretro.server.repo.PatientRepo;
import com.infuretro.server.repo.PoleRepo;
import com.infuretro.server.service.AlertService;
import com.infuretro.server.service.WardService;
import jakarta.validation.constraints.NotBlank;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

/** 환자 앱 전용 (role PATIENT). 자기 정보만 볼 수 있다. */
@RestController
@RequestMapping("/api/v1/me")
public class MeController {
    private static final int NOTICE_LIMIT = 30;
    private final WardService ward; private final PatientRepo patients; private final AlertRepo alerts; private final AlertService alertSvc;
    private final PoleRepo poles; private final DeviceTokenRepo tokens;

    public MeController(WardService ward, PatientRepo patients, AlertRepo alerts, AlertService alertSvc, PoleRepo poles, DeviceTokenRepo tokens) {
        this.ward = ward; this.patients = patients; this.alerts = alerts; this.alertSvc = alertSvc; this.poles = poles; this.tokens = tokens;
    }

    public record TokenReq(@NotBlank String token, String platform) {}

    /** 퇴원한 환자의 토큰(앱 로그인 · 바로 보기 QR)은 더 이상 쓸 수 없다. */
    private long pid(Authentication a) {
        long id = CurrentUser.of(a).id();
        boolean active = patients.findById(id).map(p -> p.dischargedAt == null).orElse(false);
        if (!active) throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.UNAUTHORIZED, "퇴원 처리되어 더 이상 볼 수 없습니다");
        return id;
    }

    @GetMapping("/status")
    public Views.PatientStatus status(Authentication a) { return ward.patientStatus(pid(a)); }

    /** 환자에게 보여 줄 알림 이력 (내부 정보 pattern·확률은 빼고) */
    @GetMapping("/alerts")
    public List<Map<String, Object>> alerts(Authentication a) {
        var visible = new ArrayList<Alert>(NOTICE_LIMIT);
        boolean hasCall = false;
        for (Alert alert : alerts.findByPatientIdOrderByCreatedAtDesc(pid(a))) {
            if (alert.type == Alert.Type.DEVICE_OFFLINE || alert.type == Alert.Type.BATTERY_LOW || alert.type == Alert.Type.SENSOR_FAULT) continue;
            // 재호출·확인은 기존 알림의 생성 시각을 바꾸지 않는다. 최신 호출 한 건은 목록에 남긴다.
            if (visible.size() < NOTICE_LIMIT) visible.add(alert);
            else if (alert.type == Alert.Type.NURSE_CALL) visible.set(NOTICE_LIMIT - 1, alert);
            if (alert.type == Alert.Type.NURSE_CALL) hasCall = true;
            if (visible.size() == NOTICE_LIMIT && hasCall) break;
        }
        return visible.stream()
                .map(x -> Map.<String, Object>of("id", x.id, "type", x.type.name(), "message", friendly(x.type),
                        "status", x.status.name(), "createdAt", x.createdAt)).toList();
    }

    /** 앱의 '간호사 호출' 버튼 */
    @PostMapping("/call-nurse")
    public Map<String, Object> call(Authentication a) {
        Patient p = patients.findById(pid(a)).orElseThrow();
        if (p.dischargedAt != null || p.bed == null || p.bed.room == null || p.bed.room.wardId == null)
            throw new ResponseStatusException(HttpStatus.CONFLICT, "현재 침상을 확인할 수 없어요. 병동에 직접 연락해 주세요.");
        String poleId = poles.findByBedId(p.bed.id).map(x -> x.id).orElse(null);
        Alert al = alertSvc.raise(Alert.Type.NURSE_CALL, new AlertService.Ctx(p.bed.room.wardId, p, null, poleId, null),
                new AlertService.Extra(null, null, null, null, null, "앱에서 호출"));
        return Map.of("alertId", al.id, "message", "간호사에게 호출을 보냈어요.");
    }

    @PostMapping("/device-token")
    public void token(@RequestBody TokenReq r, Authentication a) {
        DeviceToken t = tokens.findById(r.token()).orElseGet(DeviceToken::new);
        t.token = r.token(); t.patientId = pid(a); t.nurseId = null; t.platform = r.platform(); t.updatedAt = Instant.now();
        tokens.save(t);
    }

    static String friendly(Alert.Type t) {
        return switch (t) {
            case FREE_FLOW, OCCLUSION, BACKFLOW -> "수액 흐름에 이상이 감지됐어요";
            case POLE_FALL -> "폴대가 넘어진 것으로 감지됐어요";
            case EMPTY -> "수액 소진 알림이 발생했어요";
            case LOW, CHANGE_SOON -> "수액이 거의 다 들어갔어요";
            case NURSE_CALL -> "간호사를 호출했어요";
            case RECOVERED -> "수액이 다시 정상적으로 들어가고 있어요";
            case BAG_CHANGED -> "새 수액으로 교체되었어요";
            case COMPLETED -> "투여가 끝났어요";
            default -> t.text;
        };
    }
}
