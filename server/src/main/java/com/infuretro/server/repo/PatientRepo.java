package com.infuretro.server.repo;

import com.infuretro.server.domain.Patient;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface PatientRepo extends JpaRepository<Patient, Long> {
    Optional<Patient> findByPhoneAndDischargedAtIsNull(String phone);
    Optional<Patient> findByBedIdAndDischargedAtIsNull(Long bedId);
    @Query("select p from Patient p where p.dischargedAt is null and p.bed.room.wardId = ?1")
    List<Patient> findActiveInWard(String wardId);
}
