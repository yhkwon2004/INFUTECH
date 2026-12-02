package com.infuretro.server.domain;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "device_token")
public class DeviceToken {
    @Id public String token;
    @Column(name = "patient_id") public Long patientId;
    @Column(name = "nurse_id") public Long nurseId;
    public String platform;
    @Column(name = "updated_at") public Instant updatedAt = Instant.now();
}
