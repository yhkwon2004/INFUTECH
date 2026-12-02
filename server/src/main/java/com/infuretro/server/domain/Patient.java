package com.infuretro.server.domain;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "patient")
public class Patient {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    public String name;
    @Column(name = "birth_date") public LocalDate birthDate;
    public String sex;
    public String phone;
    @JsonIgnore @Column(name = "pin_hash") public String pinHash;
    @ManyToOne(fetch = FetchType.EAGER) @JoinColumn(name = "bed_id") public Bed bed;
    @ManyToOne(fetch = FetchType.EAGER) @JoinColumn(name = "nurse_id") public Nurse nurse;
    public String note;
    @Column(name = "admitted_at") public Instant admittedAt = Instant.now();
    @Column(name = "discharged_at") public Instant dischargedAt;

    /** 화면 표시용 이름 마스킹: 홍길동 → 홍*동, 김수 → 김* */
    public String maskedName() {
        if (name == null || name.length() < 2) return name;
        if (name.length() == 2) return name.charAt(0) + "*";
        return name.charAt(0) + "*".repeat(name.length() - 2) + name.charAt(name.length() - 1);
    }
}
