package com.infuretro.server.service;

import com.infuretro.server.config.AppProperties;
import com.infuretro.server.domain.Pole;
import com.infuretro.server.repo.PoleRepo;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * 폴대별 장치 키. 발급할 때 원문을 한 번만 돌려주고 DB에는 SHA-256만 저장한다.
 * 키는 무작위 32바이트라 느린 해시(bcrypt)가 필요 없고, 매 요청 검증이 가볍다.
 */
@Service
public class DeviceKeyService {
    private static final SecureRandom RNG = new SecureRandom();
    private final PoleRepo poles; private final AppProperties props;

    public DeviceKeyService(PoleRepo poles, AppProperties props) { this.poles = poles; this.props = props; }

    @Transactional
    public String issue(Pole p) {
        byte[] b = new byte[32]; RNG.nextBytes(b);
        String key = "ivp_" + Base64.getUrlEncoder().withoutPadding().encodeToString(b);
        p.deviceKeyHash = sha256(key); p.keyIssuedAt = Instant.now();
        poles.save(p);
        return key;
    }

    /** 폴대 키가 발급돼 있으면 그것과, 없으면 공용 키(DEVICE_KEY)와 비교 */
    public boolean verify(Pole p, String key) {
        if (key == null || key.isBlank()) return false;
        if (p != null && p.deviceKeyHash != null)
            return MessageDigest.isEqual(p.deviceKeyHash.getBytes(StandardCharsets.US_ASCII), sha256(key).getBytes(StandardCharsets.US_ASCII));
        String shared = props.device() == null ? null : props.device().key();
        return shared != null && shared.length() >= 16
                && MessageDigest.isEqual(shared.getBytes(StandardCharsets.UTF_8), key.getBytes(StandardCharsets.UTF_8));
    }

    static String sha256(String s) {
        try { return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(s.getBytes(StandardCharsets.UTF_8))); }
        catch (Exception e) { throw new IllegalStateException(e); }
    }
}
