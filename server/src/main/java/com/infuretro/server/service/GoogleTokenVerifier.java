package com.infuretro.server.service;

import com.infuretro.server.config.AppProperties;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;

/**
 * 구글 ID 토큰(Google Identity Services가 브라우저 · 앱에 주는 JWT) 검증.
 * 서명(구글 공개키 JWKS, RS256) · 발급자(accounts.google.com) · 대상(우리 클라이언트 ID) · 만료 · 이메일 인증을 확인한다.
 */
@Component
public class GoogleTokenVerifier {
    public record GoogleUser(String subject, String email, String name) {}

    private final String clientId;
    private JwtDecoder decoder;

    public GoogleTokenVerifier(AppProperties props) {
        AppProperties.Google g = props.google();
        this.clientId = g == null ? "" : nz(g.clientId());
        if (!clientId.isEmpty()) this.decoder = build(NimbusJwtDecoder.withJwkSetUri(g.jwkSetUri()).build());
    }

    /** 테스트용: 서명 검증기를 바꿔 끼운다 (발급자 · 대상 검사는 그대로). */
    public void useDecoder(NimbusJwtDecoder d) { this.decoder = build(d); }

    private JwtDecoder build(NimbusJwtDecoder d) {
        d.setJwtValidator(new DelegatingOAuth2TokenValidator<>(
                JwtValidators.createDefault(),
                jwt -> List.of("accounts.google.com", "https://accounts.google.com").contains(String.valueOf(jwt.getClaims().get("iss")))
                        ? OAuth2TokenValidatorResult.success() : fail("발급자가 구글이 아님"),
                jwt -> jwt.getAudience() != null && jwt.getAudience().contains(clientId)
                        ? OAuth2TokenValidatorResult.success() : fail("다른 앱용 토큰")));
        return d;
    }

    public boolean enabled() { return decoder != null; }
    public String clientId() { return clientId; }

    public GoogleUser verify(String idToken) {
        if (!enabled()) throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "구글 로그인이 설정되지 않았습니다");
        Jwt jwt;
        try { jwt = decoder.decode(idToken); }
        catch (JwtException e) { throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "구글 인증을 확인할 수 없습니다"); }
        if (Boolean.FALSE.equals(jwt.getClaimAsBoolean("email_verified")))
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "이메일 인증이 안 된 구글 계정입니다");
        return new GoogleUser(jwt.getSubject(), jwt.getClaimAsString("email"), jwt.getClaimAsString("name"));
    }

    private static OAuth2TokenValidatorResult fail(String m) { return OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token", m, null)); }
    private static String nz(String s) { return s == null ? "" : s.trim(); }
}
