package com.infuretro.server.config;

import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

/** JWT 인증 정보에서 사용자 종류 · ID · 병동을 꺼낸다. */
public record CurrentUser(String kind, long id, String role, String wardId, String name) {
    public static CurrentUser of(Authentication auth) {
        if (auth == null || !(auth.getPrincipal() instanceof Jwt jwt))
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
        String[] sub = jwt.getSubject().split(":", 2);
        return new CurrentUser(sub[0], Long.parseLong(sub[1]), jwt.getClaimAsString("role"),
                jwt.getClaimAsString("ward"), jwt.getClaimAsString("name"));
    }
    public boolean isNurse() { return "nurse".equals(kind); }
    public boolean isHead() { return "HEAD".equals(role); }
}
