package com.infuretro.server.web;

import com.infuretro.server.config.CurrentUser;
import com.infuretro.server.config.JwtService;
import com.infuretro.server.repo.NurseRepo;
import com.infuretro.server.repo.PatientRepo;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {
    private final NurseRepo nurses; private final PatientRepo patients; private final PasswordEncoder enc; private final JwtService jwt;

    public AuthController(NurseRepo nurses, PatientRepo patients, PasswordEncoder enc, JwtService jwt) {
        this.nurses = nurses; this.patients = patients; this.enc = enc; this.jwt = jwt;
    }

    public record NurseLogin(@NotBlank String employeeNo, @NotBlank String password) {}
    public record PatientLogin(@NotBlank String phone, @NotBlank String pin) {}

    @PostMapping("/login")
    public Map<String, Object> login(@Valid @RequestBody NurseLogin r) {
        var n = nurses.findByEmployeeNo(r.employeeNo().trim())
                .filter(x -> enc.matches(r.password(), x.passwordHash))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "사번 또는 비밀번호가 맞지 않습니다"));
        String token = jwt.issue("nurse:" + n.id, n.role.name(), n.wardId, n.name);
        return Map.of("token", token, "user", Map.of("id", n.id, "name", n.name, "role", n.role.name(),
                "wardId", n.wardId, "employeeNo", n.employeeNo));
    }

    @PostMapping("/patient-login")
    public Map<String, Object> patientLogin(@Valid @RequestBody PatientLogin r) {
        String phone = r.phone().replaceAll("[^0-9]", "").replaceFirst("^(\\d{3})(\\d{3,4})(\\d{4})$", "$1-$2-$3");
        var p = patients.findByPhoneAndDischargedAtIsNull(phone)
                .filter(x -> x.pinHash != null && enc.matches(r.pin(), x.pinHash))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "전화번호 또는 PIN이 맞지 않습니다"));
        String ward = p.bed == null ? null : p.bed.room.wardId;
        String token = jwt.issue("patient:" + p.id, "PATIENT", ward, p.name);
        return Map.of("token", token, "user", Map.of("id", p.id, "name", p.name, "role", "PATIENT",
                "bed", p.bed == null ? "" : p.bed.label));
    }

    @GetMapping("/me")
    public CurrentUser me(Authentication auth) { return CurrentUser.of(auth); }
}
