package com.infuretro.server;

import static org.junit.jupiter.api.Assertions.*;

import com.infuretro.server.config.AppProperties;
import com.infuretro.server.service.GoogleTokenVerifier;
import com.nimbusds.jose.jwk.JWKSet;
import com.nimbusds.jose.jwk.RSAKey;
import com.nimbusds.jose.jwk.source.ImmutableJWKSet;
import com.nimbusds.jose.proc.SecurityContext;
import java.security.KeyPairGenerator;
import java.security.interfaces.RSAPrivateKey;
import java.security.interfaces.RSAPublicKey;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jose.jws.SignatureAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.web.server.ResponseStatusException;

/** 구글 ID 토큰 검증: 서명 · 발급자 · 대상(클라이언트 ID) · 만료 · 이메일 인증 */
class GoogleTokenVerifierTest {
    static final String CLIENT = "test-client.apps.googleusercontent.com";
    GoogleTokenVerifier v;
    JwtEncoder enc;

    @BeforeEach
    void setUp() throws Exception {
        var g = KeyPairGenerator.getInstance("RSA"); g.initialize(2048);
        var kp = g.generateKeyPair();
        RSAKey jwk = new RSAKey.Builder((RSAPublicKey) kp.getPublic()).privateKey((RSAPrivateKey) kp.getPrivate()).keyID("k1").build();
        enc = new NimbusJwtEncoder(new ImmutableJWKSet<SecurityContext>(new JWKSet(jwk)));
        var props = new AppProperties(new AppProperties.Jwt("x".repeat(32), 1), List.of(), null, null, null, null, false,
                new AppProperties.Google(CLIENT, "http://unused"), null, null, 0);
        v = new GoogleTokenVerifier(props);
        v.useDecoder(NimbusJwtDecoder.withPublicKey((RSAPublicKey) kp.getPublic()).build());
    }

    String token(String iss, String aud, Instant exp, boolean verified) {
        var c = JwtClaimsSet.builder().issuer(iss).audience(List.of(aud)).subject("1234567890").issuedAt(exp.minusSeconds(3600))
                .expiresAt(exp).claim("email", "nurse@example.com").claim("email_verified", verified).build();
        return enc.encode(JwtEncoderParameters.from(JwsHeader.with(SignatureAlgorithm.RS256).keyId("k1").build(), c)).getTokenValue();
    }

    @Test void validToken() {
        var u = v.verify(token("https://accounts.google.com", CLIENT, Instant.now().plusSeconds(600), true));
        assertEquals("1234567890", u.subject());
        assertEquals("nurse@example.com", u.email());
    }

    @Test void rejectsOtherAudience() {
        assertThrows(ResponseStatusException.class, () -> v.verify(token("accounts.google.com", "other-app", Instant.now().plusSeconds(600), true)));
    }

    @Test void rejectsOtherIssuer() {
        assertThrows(ResponseStatusException.class, () -> v.verify(token("https://evil.example", CLIENT, Instant.now().plusSeconds(600), true)));
    }

    @Test void rejectsExpired() {
        assertThrows(ResponseStatusException.class, () -> v.verify(token("accounts.google.com", CLIENT, Instant.now().minusSeconds(600), true)));
    }

    @Test void rejectsUnverifiedEmail() {
        assertThrows(ResponseStatusException.class, () -> v.verify(token("accounts.google.com", CLIENT, Instant.now().plusSeconds(600), false)));
    }

    @Test void rejectsGarbage() {
        assertThrows(ResponseStatusException.class, () -> v.verify("not-a-jwt"));
    }
}
