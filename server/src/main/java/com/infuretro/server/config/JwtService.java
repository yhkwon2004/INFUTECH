package com.infuretro.server.config;

import com.nimbusds.jose.jwk.source.ImmutableSecret;
import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.util.Base64;
import org.springframework.jdbc.core.JdbcTemplate;
import java.time.Duration;
import java.time.Instant;
import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.oauth2.core.DelegatingOAuth2TokenValidator;
import org.springframework.stereotype.Component;

/** HS256 JWT 발급 · 검증. subject = "nurse:{id}" 또는 "patient:{id}", role = HEAD/NURSE/PATIENT. */
@Component
public class JwtService {
    private final JwtEncoder encoder;
    private final JwtDecoder decoder;
    private final Duration ttl;

    /** 서명 키: JWT_SECRET(32바이트 이상)이 있으면 그것, 없으면 DB(app_secret)에 한 번 만들어 둔 값을 모든 인스턴스가 공유한다. */
    public JwtService(AppProperties props, JdbcTemplate db, SessionAccount account) {
        String configured = props.jwt().secret();
        byte[] key = configured == null || configured.isBlank() ? sharedSecret(db).getBytes(StandardCharsets.UTF_8)
                : configured.getBytes(StandardCharsets.UTF_8);
        if (key.length < 32) throw new IllegalStateException("infu.jwt.secret 은 32바이트 이상이어야 합니다");
        SecretKey sk = new SecretKeySpec(key, "HmacSHA256");
        this.encoder = new NimbusJwtEncoder(new ImmutableSecret<>(sk));
        var verifier = NimbusJwtDecoder.withSecretKey(sk).macAlgorithm(MacAlgorithm.HS256).build();
        verifier.setJwtValidator(new DelegatingOAuth2TokenValidator<>(JwtValidators.createDefault(), account));
        this.decoder = verifier;
        this.ttl = Duration.ofHours(props.jwt().ttlHours());
    }

    public String issue(String subject, String role, String wardId, String name) { return issue(subject, role, wardId, name, ttl); }

    /** 유효 기간을 따로 정해 발급 (환자 바로 보기 QR 등). */
    public String issue(String subject, String role, String wardId, String name, Duration ttl) {
        Instant now = Instant.now();
        JwtClaimsSet.Builder c = JwtClaimsSet.builder().subject(subject).issuedAt(now).expiresAt(now.plus(ttl))
                .claim("role", role).claim("name", name);
        if (wardId != null) c.claim("ward", wardId);
        JwsHeader h = JwsHeader.with(MacAlgorithm.HS256).build();
        return encoder.encode(JwtEncoderParameters.from(h, c.build())).getTokenValue();
    }

    public JwtDecoder decoder() { return decoder; }

    private static String sharedSecret(JdbcTemplate db) {
        byte[] b = new byte[48]; new SecureRandom().nextBytes(b);
        db.update("INSERT INTO app_secret (name, value) VALUES ('jwt', ?) ON CONFLICT (name) DO NOTHING",
                Base64.getUrlEncoder().withoutPadding().encodeToString(b));
        return db.queryForObject("SELECT value FROM app_secret WHERE name = 'jwt'", String.class);
    }
}
