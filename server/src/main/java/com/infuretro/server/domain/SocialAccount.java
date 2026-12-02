package com.infuretro.server.domain;

import jakarta.persistence.*;
import java.time.Instant;

/** 소셜 계정(구글) ↔ 간호사/환자 연결. 한 사람당 공급자별 1개. */
@Entity
@Table(name = "social_account")
public class SocialAccount {
    public enum Provider { GOOGLE }
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    @Enumerated(EnumType.STRING) public Provider provider;
    public String subject;
    public String email;
    @Column(name = "nurse_id") public Long nurseId;
    @Column(name = "patient_id") public Long patientId;
    @Column(name = "linked_at") public Instant linkedAt = Instant.now();
    @Column(name = "last_login_at") public Instant lastLoginAt;
}
