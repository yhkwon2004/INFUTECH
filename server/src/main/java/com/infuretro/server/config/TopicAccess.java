package com.infuretro.server.config;

import java.time.Instant;
import java.util.Set;
import org.springframework.security.oauth2.jwt.Jwt;

/** 토큰 원본을 채널 레지스트리에 보관하지 않는다. */
record TopicAccess(Set<String> destinations, Instant expiresAt) {
    static TopicAccess forToken(Jwt token) {
        String role = token.getClaimAsString("role");
        String subject = token.getSubject();
        String ward = token.getClaimAsString("ward");
        Set<String> topics;
        if ("PATIENT".equals(role) && subject != null && subject.matches("patient:[1-9][0-9]*")) {
            topics = Set.of("/topic/patient/" + subject.substring("patient:".length()));
        } else if (("HEAD".equals(role) || "NURSE".equals(role)) && subject != null
                && subject.matches("nurse:[1-9][0-9]*") && ward != null && !ward.isBlank()
                && !ward.matches(".*[/{}*?].*")) {
            topics = Set.of("/topic/ward/" + ward, "/topic/alerts/" + ward);
        } else throw new IllegalArgumentException("구독 권한 없음");
        return new TopicAccess(topics, token.getExpiresAt());
    }

    boolean allows(String destination) {
        return expiresAt != null && expiresAt.isAfter(Instant.now())
                && destination != null && destinations.contains(destination);
    }
}
