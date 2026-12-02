package com.infuretro.server.repo;

import com.infuretro.server.domain.Nurse;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface NurseRepo extends JpaRepository<Nurse, Long> {
    Optional<Nurse> findByEmployeeNo(String employeeNo);
    List<Nurse> findByWardIdOrderByName(String wardId);
    List<Nurse> findByWardIdAndRole(String wardId, Nurse.Role role);
}
