package com.infuretro.server.config;

import com.infuretro.server.domain.Nurse;
import com.infuretro.server.repo.NurseRepo;
import com.infuretro.server.repo.PatientRepo;
import java.time.Instant;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;

/** 서명과 시각을 검증한 뒤 실제 입원 상태 또는 현재 소속 병동·직급까지 대조한다. */
@Component
public class SessionAccount implements OAuth2TokenValidator<Jwt> {
    private final NurseRepo nurses;
    private final PatientRepo patients;

    public SessionAccount(NurseRepo nurses, PatientRepo patients) {
        this.nurses = nurses;
        this.patients = patients;
    }

    @Override
    public OAuth2TokenValidatorResult validate(Jwt token) {
        if (token.getExpiresAt() != null && token.getExpiresAt().isAfter(Instant.now()) && active(token))
            return OAuth2TokenValidatorResult.success();
        return OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token"));
    }

    private boolean active(Jwt token) {
        String sub = token.getSubject();
        String role = token.getClaimAsString("role");
        if (sub == null || !sub.matches("(patient|nurse):[1-9][0-9]*")) return false;
        long id;
        try {
            id = Long.parseLong(sub.substring(sub.indexOf(':') + 1));
        } catch (NumberFormatException ex) {
            return false;
        }
        if (sub.startsWith("patient:"))
            return "PATIENT".equals(role) && patients.existsByIdAndDischargedAtIsNull(id);
        String ward = token.getClaimAsString("ward");
        return ("HEAD".equals(role) || "NURSE".equals(role)) && ward != null && !ward.isBlank()
                && nurses.existsByIdAndWardIdAndRole(id, ward, Nurse.Role.valueOf(role));
    }
}
