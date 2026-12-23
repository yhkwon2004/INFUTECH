package com.infuretro.server.web;

import java.util.List;
import java.util.Optional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/** Flutter domesticPhone과 같은 규칙으로 입원·수정·로그인에 쓸 번호를 만든다. */
final class PatientPhone {
    private PatientPhone() {}

    static Optional<String> canonical(String value) {
        if (value == null || value.length() > 64) return Optional.empty();
        String digits = value.replaceAll("(?U)[\\s().‐‑–-]", "");
        if (digits.startsWith("+82")) {
            digits = digits.substring(3);
            if (!digits.startsWith("0")) digits = "0" + digits;
        }
        if (!digits.matches("01[0-9]{8,9}")) return Optional.empty();
        int split = digits.length() - 4;
        return Optional.of(digits.substring(0, 3) + "-" + digits.substring(3, split) + "-" + digits.substring(split));
    }

    static String forRegistration(String value) {
        if (value == null || value.isBlank()) return null;
        return canonical(value).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.BAD_REQUEST, "휴대폰 번호를 확인해 주세요"));
    }

    // 기존 병동에서 하이픈을 생략하거나 국제 형식으로 저장한 경우도 지원한다.
    static List<String> variants(String phone) {
        String digits = phone.replace("-", "");
        return List.of(phone, digits, phone.replace('-', ' '), "+82" + digits.substring(1),
                "+82 " + phone.substring(1).replace('-', ' '), "+82-" + phone.substring(1));
    }
}
