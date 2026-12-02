package com.infuretro.server.domain;

import jakarta.persistence.*;
import java.io.Serializable;
import java.time.Instant;
import java.util.Objects;

@Entity
@Table(name = "telemetry_sample")
@IdClass(TelemetrySample.Key.class)
public class TelemetrySample {
    @Id @Column(name = "infusion_id") public Long infusionId;
    @Id public Instant ts;
    @Column(name = "weight_g") public Float weightG;
    @Column(name = "flow_mlh") public Float flowMlh;
    @Column(name = "remaining_ml") public Float remainingMl;
    public String label;
    @Column(name = "p_free_flow") public Float pFreeFlow;
    @Column(name = "p_occlusion") public Float pOcclusion;

    public static class Key implements Serializable {
        public Long infusionId; public Instant ts;
        @Override public boolean equals(Object o) {
            return o instanceof Key k && Objects.equals(infusionId, k.infusionId) && Objects.equals(ts, k.ts);
        }
        @Override public int hashCode() { return Objects.hash(infusionId, ts); }
    }
}
