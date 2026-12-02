package com.infuretro.server.domain;

import jakarta.persistence.*;

@Entity
@Table(name = "bed")
public class Bed {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    @ManyToOne(fetch = FetchType.EAGER) @JoinColumn(name = "room_id") public Room room;
    public String label;
    public int position;
}
