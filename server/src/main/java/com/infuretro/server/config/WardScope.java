package com.infuretro.server.config;

import com.infuretro.server.domain.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/** URL·본문의 ID만으로 접근을 허용하지 않는다. 병동 밖의 자원은 없는 자원과 같은 응답을 보낸다. */
public final class WardScope {
    private WardScope() {}

    public static void require(String ward, String owner) {
        if (ward == null || ward.isBlank() || !ward.equals(owner))
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "찾을 수 없음");
    }

    public static Bed bed(String ward, Bed bed) {
        require(ward, bed == null || bed.room == null ? null : bed.room.wardId);
        return bed;
    }

    public static Patient patient(String ward, Patient p) {
        bed(ward, p == null || p.dischargedAt != null ? null : p.bed);
        return p;
    }

    public static Infusion infusion(String ward, Infusion i) {
        patient(ward, i.patient);
        return i;
    }

    public static Pole pole(String ward, Pole p) {
        require(ward, p.wardId);
        if (p.bed != null) bed(ward, p.bed);
        return p;
    }

    public static Nurse nurse(String ward, Nurse n) {
        require(ward, n.wardId);
        return n;
    }
}
