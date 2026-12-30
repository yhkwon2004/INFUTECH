package com.infuretro.server.web;

import com.infuretro.server.config.CurrentUser;
import com.infuretro.server.domain.Patient;
import com.infuretro.server.repo.*;
import com.infuretro.server.service.Broadcaster;
import com.infuretro.server.service.WardService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/v1/patients")
public class PatientController {
    private final PatientRepo patients; private final BedRepo beds; private final NurseRepo nurses; private final InfusionRepo infusions;
    private final AlertRepo alerts; private final WardService ward; private final Broadcaster bc; private final PasswordEncoder enc;
    private final com.infuretro.server.config.JwtService jwt;

    public PatientController(PatientRepo patients, BedRepo beds, NurseRepo nurses, InfusionRepo infusions, AlertRepo alerts,
                             WardService ward, Broadcaster bc, PasswordEncoder enc, com.infuretro.server.config.JwtService jwt) {
        this.jwt = jwt;
        this.patients = patients; this.beds = beds; this.nurses = nurses; this.infusions = infusions; this.alerts = alerts;
        this.ward = ward; this.bc = bc; this.enc = enc;
    }

    public record AdmitReq(@NotBlank String name, LocalDate birthDate, String sex, String phone, String pin,
                           Long bedId, Long nurseId, String note) {}
    public record UpdateReq(Long bedId, Long nurseId, String note, String phone, String pin) {}

    @GetMapping
    public List<Views.PatientView> list(Authentication auth) {
        return patients.findActiveInWard(CurrentUser.of(auth).wardId()).stream().map(ward::patientView).toList();
    }

    @GetMapping("/{id}")
    public Object detail(@PathVariable long id) {
        Patient p = patients.findById(id).orElseThrow();
        return java.util.Map.of(
                "patient", ward.patientView(p),
                "infusions", infusions.findByPatientIdOrderByPrescribedAtDesc(id).stream()
                        .map(i -> ward.infusionView(i, true, List.of())).toList(),
                "alerts", alerts.findByPatientIdOrderByCreatedAtDesc(id).stream().limit(50).map(ward::alertView).toList());
    }

    @PostMapping
    @Transactional
    public Views.PatientView admit(@Valid @RequestBody AdmitReq r) {
        Patient p = new Patient();
        p.name = r.name().trim(); p.birthDate = r.birthDate(); p.sex = r.sex(); p.phone = r.phone(); p.note = r.note();
        if (r.pin() != null) p.pinHash = pin(r.pin());
        apply(p, r.bedId(), r.nurseId());
        patients.save(p);
        bc.bedOfPatient(p.id);
        return ward.patientView(p);
    }

    @PatchMapping("/{id}")
    @Transactional
    public Views.PatientView update(@PathVariable long id, @RequestBody UpdateReq r) {
        Patient p = patients.findById(id).orElseThrow();
        if (r.note() != null) p.note = r.note();
        if (r.phone() != null) p.phone = r.phone();
        if (r.pin() != null) p.pinHash = pin(r.pin());
        apply(p, r.bedId(), r.nurseId());
        bc.bedOfPatient(p.id);
        return ward.patientView(p);
    }

    /**
     * 환자 바로 보기 링크: QR을 찍으면 앱 설치 · 로그인 없이 자기 수액 상태 화면(/p)이 열린다.
     * 그 환자 한 명의 조회 · 간호사 호출만 되는 토큰이고, 72시간 뒤 또는 퇴원하면 쓸 수 없다.
     */
    @PostMapping("/{id}/quick-link")
    public java.util.Map<String, Object> quickLink(@PathVariable long id, Authentication auth) {
        Patient p = patients.findById(id).orElseThrow();
        String wardId = p.bed == null ? null : p.bed.room.wardId;
        if (p.dischargedAt != null || (wardId != null && !wardId.equals(CurrentUser.of(auth).wardId())))
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "이 병동의 입원 환자가 아닙니다");
        java.time.Duration ttl = java.time.Duration.ofHours(QUICK_LINK_HOURS);
        String token = jwt.issue("patient:" + p.id, "PATIENT", wardId, p.name, ttl);
        return java.util.Map.of("token", token, "path", "/p", "expiresAt", java.time.Instant.now().plus(ttl), "hours", QUICK_LINK_HOURS);
    }
    private static final int QUICK_LINK_HOURS = 72;

    @PostMapping("/{id}/discharge")
    @Transactional
    public void discharge(@PathVariable long id) {
        Patient p = patients.findById(id).orElseThrow();
        if (!infusions.findActiveByPatient(id).isEmpty())
            throw new ResponseStatusException(HttpStatus.CONFLICT, "진행 중인 투여를 먼저 종료하세요");
        Long bed = p.bed == null ? null : p.bed.id;
        p.dischargedAt = Instant.now(); p.bed = null;
        patients.save(p);
        if (bed != null) bc.bedOfPatient(null);
    }

    private void apply(Patient p, Long bedId, Long nurseId) {
        if (bedId != null) {
            patients.findByBedIdAndDischargedAtIsNull(bedId).filter(o -> !o.id.equals(p.id)).ifPresent(o -> {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "이미 환자가 있는 침상입니다");
            });
            p.bed = beds.findById(bedId).orElseThrow();
        }
        if (nurseId != null) p.nurse = nurses.findById(nurseId).orElseThrow();
    }

    private String pin(String pin) {
        if (!pin.matches("\\d{6}")) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "PIN은 숫자 6자리");
        return enc.encode(pin);
    }
}
