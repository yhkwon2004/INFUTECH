package com.infuretro.server.web;

import com.infuretro.server.config.CurrentUser;
import com.infuretro.server.config.WardScope;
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

    public PatientController(PatientRepo patients, BedRepo beds, NurseRepo nurses, InfusionRepo infusions, AlertRepo alerts,
                             WardService ward, Broadcaster bc, PasswordEncoder enc) {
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
    public Object detail(@PathVariable long id, Authentication auth) {
        Patient p = WardScope.patient(CurrentUser.of(auth).wardId(), patients.findById(id).orElseThrow());
        var history = alerts.findByPatientIdOrderByCreatedAtDesc(id).stream()
                .filter(a -> p.bed.room.wardId.equals(a.wardId)).toList();
        return java.util.Map.of(
                "patient", ward.patientView(p),
                "infusions", ward.infusionHistory(p, history),
                "alerts", history.stream().limit(50).map(ward::alertView).toList());
    }

    @PostMapping
    @Transactional
    public Views.PatientView admit(@Valid @RequestBody AdmitReq r, Authentication auth) {
        // 소속 병동은 배정한 침상에서 정한다. 침상 없는 입원은 어느 병동에서도 관리할 수 없다.
        if (r.bedId() == null) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "침상을 선택해 주세요");
        Patient p = new Patient();
        p.name = r.name().trim(); p.birthDate = r.birthDate(); p.sex = r.sex(); p.phone = checkedPhone(r.phone(), p.id); p.note = r.note();
        if (r.pin() != null) p.pinHash = pin(r.pin());
        apply(p, r.bedId(), r.nurseId(), CurrentUser.of(auth).wardId());
        patients.save(p);
        bc.bedOfPatient(p.id);
        return ward.patientView(p);
    }

    @PatchMapping("/{id}")
    @Transactional
    public Views.PatientView update(@PathVariable long id, @RequestBody UpdateReq r, Authentication auth) {
        Patient p = WardScope.patient(CurrentUser.of(auth).wardId(), patients.findById(id).orElseThrow());
        var previous = p.bed;
        if (r.note() != null) p.note = r.note();
        if (r.phone() != null) p.phone = checkedPhone(r.phone(), p.id);
        if (r.pin() != null) p.pinHash = pin(r.pin());
        apply(p, r.bedId(), r.nurseId(), CurrentUser.of(auth).wardId());
        if (!previous.id.equals(p.bed.id)) bc.bed(previous);
        bc.bedOfPatient(p.id);
        return ward.patientView(p);
    }

    @PostMapping("/{id}/discharge")
    @Transactional
    public void discharge(@PathVariable long id, Authentication auth) {
        Patient p = WardScope.patient(CurrentUser.of(auth).wardId(), patients.findById(id).orElseThrow());
        if (!infusions.findActiveByPatient(id).isEmpty())
            throw new ResponseStatusException(HttpStatus.CONFLICT, "진행 중인 투여를 먼저 종료하세요");
        var previous = p.bed;
        p.dischargedAt = Instant.now(); p.bed = null;
        patients.save(p);
        bc.bed(previous);
    }

    private void apply(Patient p, Long bedId, Long nurseId, String wardId) {
        if (bedId != null) {
            var bed = WardScope.bed(wardId, beds.findById(bedId).orElseThrow());
            patients.findByBedIdAndDischargedAtIsNull(bedId).filter(o -> !o.id.equals(p.id)).ifPresent(o -> {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "이미 환자가 있는 침상입니다");
            });
            p.bed = bed;
        }
        if (nurseId != null) p.nurse = WardScope.nurse(wardId, nurses.findById(nurseId).orElseThrow());
    }

    private String checkedPhone(String value, Long patientId) {
        String phone = PatientPhone.forRegistration(value);
        if (phone != null && patients.findByPhoneInAndDischargedAtIsNull(PatientPhone.variants(phone))
                .stream().anyMatch(other -> !other.id.equals(patientId)))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "환자 앱 연결 정보를 확인해 주세요");
        return phone;
    }

    private String pin(String pin) {
        if (!pin.matches("\\d{6}")) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "PIN은 숫자 6자리");
        return enc.encode(pin);
    }
}
