package com.infuretro.server.domain;

import jakarta.persistence.*;
import java.time.Instant;

/** 간호 기록 — 투여 시작·중단·속도 변경·교체·알림·확인·시간별 투여량·메모. */
@Entity
@Table(name = "infusion_record")
public class InfusionRecord {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    @Column(name = "infusion_id") public Long infusionId;
    public Instant ts = Instant.now();
    public String kind;
    public String detail;
    @Column(name = "nurse_id") public Long nurseId;

    public static InfusionRecord of(Long infusionId, String kind, String detail, Long nurseId) {
        InfusionRecord r = new InfusionRecord();
        r.infusionId = infusionId; r.kind = kind; r.detail = detail; r.nurseId = nurseId;
        return r;
    }
}
