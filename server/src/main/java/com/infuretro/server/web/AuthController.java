package com.infuretro.server.web;

import com.infuretro.server.config.CurrentUser;
import com.infuretro.server.config.JwtService;
import com.infuretro.server.domain.Nurse;
import com.infuretro.server.domain.Patient;
import com.infuretro.server.domain.SocialAccount;
import com.infuretro.server.repo.NurseRepo;
import com.infuretro.server.repo.PatientRepo;
import com.infuretro.server.repo.SocialAccountRepo;
import com.infuretro.server.service.GoogleTokenVerifier;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

/**
 * 로그인 — 아이디(사번 · 휴대폰+PIN) 로그인과 구글 로그인을 함께 쓴다.
 * 구글 계정은 기존 계정에 '연결'해 두면 그 다음부터 구글 버튼만으로 같은 계정에 들어간다.
 *   1) 처음: 구글 로그인 → NOT_LINKED → 사번/비밀번호를 한 번 입력 → 연결 + 로그인
 *   2) 또는 로그인 후 [계정 · 설정]에서 구글 연결 / 해제
 */
@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {
    private final NurseRepo nurses; private final PatientRepo patients; private final PasswordEncoder enc; private final JwtService jwt;
    private final SocialAccountRepo social; private final GoogleTokenVerifier google;

    public AuthController(NurseRepo nurses, PatientRepo patients, PasswordEncoder enc, JwtService jwt,
                          SocialAccountRepo social, GoogleTokenVerifier google) {
        this.nurses = nurses; this.patients = patients; this.enc = enc; this.jwt = jwt; this.social = social; this.google = google;
    }

    /** googleCredential 을 같이 보내면 로그인과 동시에 구글 계정을 연결한다. */
    public record NurseLogin(@NotBlank String employeeNo, @NotBlank String password, String googleCredential) {}
    public record PatientLogin(@NotBlank String phone, @NotBlank String pin, String googleCredential) {}
    public record GoogleLogin(@NotBlank String credential) {}
    public record PasswordChange(@NotBlank String current, @NotBlank String next) {}

    /** 화면이 어떤 로그인 버튼을 보여 줄지 */
    @GetMapping("/providers")
    public Map<String, Object> providers() {
        return Map.of("google", Map.of("enabled", google.enabled(), "clientId", google.clientId()));
    }

    @PostMapping("/login")
    @Transactional
    public Map<String, Object> login(@Valid @RequestBody NurseLogin r) {
        Nurse n = nurses.findByEmployeeNo(r.employeeNo().trim())
                .filter(x -> enc.matches(r.password(), x.passwordHash))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "사번 또는 비밀번호가 맞지 않습니다"));
        if (r.googleCredential() != null && !r.googleCredential().isBlank()) link(google.verify(r.googleCredential()), n.id, null);
        return nurseSession(n);
    }

    @PostMapping("/patient-login")
    @Transactional
    public Map<String, Object> patientLogin(@Valid @RequestBody PatientLogin r) {
        var matches = PatientPhone.canonical(r.phone())
                .map(phone -> patients.findByPhoneInAndDischargedAtIsNull(PatientPhone.variants(phone)))
                .orElse(List.of());
        // 기존 형식과 새 형식이 다른 환자를 가리키면 병동 확인 전까지 연결하지 않는다.
        if (matches.size() != 1 || matches.getFirst().pinHash == null || !enc.matches(r.pin(), matches.getFirst().pinHash))
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "전화번호 또는 PIN이 맞지 않습니다");
        Patient p = matches.getFirst();
        if (r.googleCredential() != null && !r.googleCredential().isBlank()) link(google.verify(r.googleCredential()), null, p.id);
        return patientSession(p);
    }

    /** 구글 로그인. 연결된 계정이 없으면 409 NOT_LINKED (+ 구글 이메일) → 화면이 아이디 로그인으로 한 번 연결하게 한다. */
    @PostMapping("/google")
    @Transactional
    public ResponseEntity<Map<String, Object>> googleLogin(@Valid @RequestBody GoogleLogin r) {
        GoogleTokenVerifier.GoogleUser g = google.verify(r.credential());
        var acc = social.findByProviderAndSubject(SocialAccount.Provider.GOOGLE, g.subject()).orElse(null);
        if (acc == null) {
            Map<String, Object> body = new LinkedHashMap<>();
            body.put("error", "NOT_LINKED");
            body.put("message", "이 구글 계정은 아직 연결되지 않았습니다. 사번으로 한 번 로그인하면 연결됩니다.");
            body.put("email", g.email() == null ? "" : g.email());
            return ResponseEntity.status(HttpStatus.CONFLICT).body(body);
        }
        acc.lastLoginAt = Instant.now();
        if (g.email() != null) acc.email = g.email();
        if (acc.nurseId != null) return ResponseEntity.ok(nurseSession(nurses.findById(acc.nurseId).orElseThrow()));
        Patient p = patients.findById(acc.patientId).filter(x -> x.dischargedAt == null)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "퇴원 처리된 계정입니다"));
        return ResponseEntity.ok(patientSession(p));
    }

    @GetMapping("/me")
    public CurrentUser me(Authentication auth) { return CurrentUser.of(auth); }

    /** 간호사 비밀번호 변경 (8자 이상, 영문 · 숫자 포함) */
    @PostMapping("/password")
    @Transactional
    public void changePassword(@Valid @RequestBody PasswordChange r, Authentication auth) {
        CurrentUser u = CurrentUser.of(auth);
        if (!u.isNurse()) throw new ResponseStatusException(HttpStatus.FORBIDDEN, "간호사 계정만 변경할 수 있습니다");
        Nurse n = nurses.findById(u.id()).orElseThrow();
        if (!enc.matches(r.current(), n.passwordHash)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "현재 비밀번호가 맞지 않습니다");
        if (r.next().length() < 8 || !r.next().matches(".*[A-Za-z].*") || !r.next().matches(".*\\d.*"))
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "새 비밀번호는 8자 이상, 영문과 숫자를 포함해야 합니다");
        n.passwordHash = enc.encode(r.next());
        nurses.save(n);
    }

    /** 내 계정에 연결된 소셜 계정 */
    @GetMapping("/links")
    public List<Map<String, Object>> links(Authentication auth) {
        CurrentUser u = CurrentUser.of(auth);
        List<SocialAccount> xs = u.isNurse() ? social.findByNurseId(u.id()) : social.findByPatientId(u.id());
        return xs.stream().map(a -> Map.<String, Object>of("provider", a.provider.name(), "email", a.email == null ? "" : a.email,
                "linkedAt", a.linkedAt)).toList();
    }

    @PostMapping("/links/google")
    @Transactional
    public Map<String, Object> linkGoogle(@Valid @RequestBody GoogleLogin r, Authentication auth) {
        CurrentUser u = CurrentUser.of(auth);
        SocialAccount a = link(google.verify(r.credential()), u.isNurse() ? u.id() : null, u.isNurse() ? null : u.id());
        return Map.of("provider", "GOOGLE", "email", a.email == null ? "" : a.email);
    }

    @DeleteMapping("/links/google")
    @Transactional
    public void unlinkGoogle(Authentication auth) {
        CurrentUser u = CurrentUser.of(auth);
        (u.isNurse() ? social.findByProviderAndNurseId(SocialAccount.Provider.GOOGLE, u.id())
                     : social.findByProviderAndPatientId(SocialAccount.Provider.GOOGLE, u.id())).ifPresent(social::delete);
    }

    // ── 내부 ──────────────────────────────────────────────────────────
    private SocialAccount link(GoogleTokenVerifier.GoogleUser g, Long nurseId, Long patientId) {
        var existing = social.findByProviderAndSubject(SocialAccount.Provider.GOOGLE, g.subject()).orElse(null);
        if (existing != null) {
            boolean same = nurseId != null ? nurseId.equals(existing.nurseId) : patientId.equals(existing.patientId);
            if (!same) throw new ResponseStatusException(HttpStatus.CONFLICT, "이 구글 계정은 다른 사용자에게 연결되어 있습니다");
            return existing;
        }
        // 한 사람당 구글 계정 1개: 이미 다른 구글 계정이 연결돼 있으면 새 것으로 바꾼다
        (nurseId != null ? social.findByProviderAndNurseId(SocialAccount.Provider.GOOGLE, nurseId)
                         : social.findByProviderAndPatientId(SocialAccount.Provider.GOOGLE, patientId)).ifPresent(social::delete);
        social.flush();
        SocialAccount a = new SocialAccount();
        a.provider = SocialAccount.Provider.GOOGLE; a.subject = g.subject(); a.email = g.email();
        a.nurseId = nurseId; a.patientId = patientId; a.lastLoginAt = Instant.now();
        return social.save(a);
    }

    private Map<String, Object> nurseSession(Nurse n) {
        String token = jwt.issue("nurse:" + n.id, n.role.name(), n.wardId, n.name);
        return Map.of("token", token, "user", Map.of("id", n.id, "name", n.name, "role", n.role.name(),
                "wardId", n.wardId, "employeeNo", n.employeeNo));
    }

    private Map<String, Object> patientSession(Patient p) {
        String ward = p.bed == null ? null : p.bed.room.wardId;
        String token = jwt.issue("patient:" + p.id, "PATIENT", ward, p.name);
        return Map.of("token", token, "user", Map.of("id", p.id, "name", p.name, "role", "PATIENT",
                "bed", p.bed == null ? "" : p.bed.label));
    }
}
