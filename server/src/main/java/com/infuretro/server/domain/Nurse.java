package com.infuretro.server.domain;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;

@Entity
@Table(name = "nurse")
public class Nurse {
    public enum Role { HEAD, NURSE }

    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) public Long id;
    @Column(name = "employee_no") public String employeeNo;
    public String name;
    @Enumerated(EnumType.STRING) public Role role;
    @Column(name = "ward_id") public String wardId;
    @JsonIgnore @Column(name = "password_hash") public String passwordHash;
    @Column(name = "on_duty") public boolean onDuty = true;
}
