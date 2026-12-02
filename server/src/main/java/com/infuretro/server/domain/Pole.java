package com.infuretro.server.domain;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "pole")
public class Pole {
    @Id public String id;
    @Column(name = "ward_id") public String wardId;
    @ManyToOne(fetch = FetchType.EAGER) @JoinColumn(name = "bed_id") public Bed bed;
    public String fw;
    public boolean online;
    @Column(name = "last_seen_at") public Instant lastSeenAt;
    @Column(name = "battery_pct") public Integer batteryPct;
    @Column(name = "battery_mv") public Integer batteryMv;
    public Boolean charging;
    @Column(name = "usb_power") public Boolean usbPower;
    public Integer rssi;
    @Column(name = "boot_id") public String bootId;
    @com.fasterxml.jackson.annotation.JsonIgnore @Column(name = "device_key_hash") public String deviceKeyHash;
    @Column(name = "key_issued_at") public Instant keyIssuedAt;
}
