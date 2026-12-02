package com.infuretro.server.domain;

import jakarta.persistence.*;

@Entity
@Table(name = "room")
public class Room {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    @Column(name = "ward_id") public String wardId;
    public String name;
}
