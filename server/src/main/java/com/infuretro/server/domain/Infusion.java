package com.infuretro.server.domain;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

/** 폴대 한 채널(갈고리)에 걸린 수액 1개의 처방과 최신 측정값. */
@Entity
@Table(name = "infusion")
public class Infusion {
    public enum Status { PRESCRIBED, RUNNING, PAUSED, COMPLETED, STOPPED;
        public boolean active() { return this == PRESCRIBED || this == RUNNING || this == PAUSED; } }

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    @ManyToOne(fetch = FetchType.EAGER) @JoinColumn(name = "patient_id") public Patient patient;
    @Column(name = "pole_id") public String poleId;
    public int channel;
    @Column(name = "drug_name") public String drugName;
    @Column(name = "volume_ml") public BigDecimal volumeMl;
    @Column(name = "rx_rate_mlh") public BigDecimal rxRateMlh;
    @Column(name = "drip_set") public int dripSet = 20;
    @Column(name = "tare_g") public BigDecimal tareG = BigDecimal.valueOf(30);
    @Enumerated(EnumType.STRING) public Status status;
    @Column(name = "prescribed_by") public String prescribedBy;
    @Column(name = "prescribed_at") public Instant prescribedAt = Instant.now();
    @Column(name = "started_at") public Instant startedAt;
    @Column(name = "ended_at") public Instant endedAt;
    public String phase;
    public String fsm;
    public String label;
    @Column(name = "p_normal") public Float pNormal;
    @Column(name = "p_free_flow") public Float pFreeFlow;
    @Column(name = "p_occlusion") public Float pOcclusion;
    @Column(name = "weight_g") public BigDecimal weightG;
    @Column(name = "flow_mlh") public BigDecimal flowMlh;
    @Column(name = "remaining_ml") public BigDecimal remainingMl;
    @Column(name = "eta_at") public Instant etaAt;
    @Column(name = "updated_at") public Instant updatedAt;

    public double remainingPct() {
        if (remainingMl == null || volumeMl == null || volumeMl.signum() == 0) return -1;
        return Math.max(0, Math.min(100, 100.0 * remainingMl.doubleValue() / volumeMl.doubleValue()));
    }
}
