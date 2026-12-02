package com.infuretro.server.config;

import com.nimbusds.jose.jwk.source.ImmutableSecret;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.stereotype.Component;

/** HS256 JWT 발급 · 검증. subject = "nurse:{id}" 또는 "patient:{id}", role = HEAD/NURSE/PATIENT. */
@Component
public class JwtService {
    private final JwtEncoder encoder;
    private final JwtDecoder decoder;
    private final Duration ttl;

    public JwtService(AppProperties props) {
        byte[] key = props.jwt().secret().getBytes(StandardCharsets.UTF_8);
        if (key.length < 32) throw new IllegalStateException("infu.jwt.secret 은 32바이트 이상이어야 합니다");
        SecretKey sk = new SecretKeySpec(key, "HmacSHA256");
        this.encoder = new NimbusJwtEncoder(new ImmutableSecret<>(sk));
        this.decoder = NimbusJwtDecoder.withSecretKey(sk).macAlgorithm(MacAlgorithm.HS256).build();
        this.ttl = Duration.ofHours(props.jwt().ttlHours());
    }

    public String issue(String subject, String role, String wardId, String name) {
        Instant now = Instant.now();
        JwtClaimsSet.Builder c = JwtClaimsSet.builder().subject(subject).issuedAt(now).expiresAt(now.plus(ttl))
                .claim("role", role).claim("name", name);
        if (wardId != null) c.claim("ward", wardId);
        JwsHeader h = JwsHeader.with(MacAlgorithm.HS256).build();
        return encoder.encode(JwtEncoderParameters.from(h, c.build())).getTokenValue();
    }

    public JwtDecoder decoder() { return decoder; }
}
