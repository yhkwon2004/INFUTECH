package com.infuretro.server.service;

import com.infuretro.server.domain.DeviceToken;
import com.infuretro.server.repo.DeviceTokenRepo;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

/**
 * 모바일 푸시. 지금은 등록된 토큰과 보낼 내용을 기록만 한다(FCM 자격 증명이 없을 때의 동작).
 * 실제 FCM 발송은 FcmSender 를 붙여 sendTo 안에서 호출하면 된다 — docs/PUSH.md 참고.
 */
@Service
public class PushService {
    private static final Logger log = LoggerFactory.getLogger(PushService.class);
    private final DeviceTokenRepo tokens;

    public PushService(DeviceTokenRepo tokens) { this.tokens = tokens; }

    public void toNurse(Long nurseId, String title, String body) {
        if (nurseId != null) sendTo(tokens.findByNurseId(nurseId), title, body);
    }

    public void toPatient(Long patientId, String title, String body) {
        if (patientId != null) sendTo(tokens.findByPatientId(patientId), title, body);
    }

    private void sendTo(List<DeviceToken> list, String title, String body) {
        for (DeviceToken t : list) log.info("[push:{}] {} — {} → {}…", t.platform, title, body, t.token.substring(0, Math.min(8, t.token.length())));
    }
}
