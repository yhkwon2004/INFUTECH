package com.infuretro.server.domain;

import jakarta.persistence.*;

/** 병동. 엔티티는 필드 접근(public 필드)으로 단순하게 둔다. */
@Entity
@Table(name = "ward")
public class Ward {
    @Id public String id;
    public String name;
}
