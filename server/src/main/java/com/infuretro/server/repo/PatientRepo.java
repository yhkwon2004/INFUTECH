package com.infuretro.server.repo;

import com.infuretro.server.domain.Patient;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface PatientRepo extends JpaRepository<Patient, Long> {
    boolean existsByIdAndDischargedAtIsNull(long id);
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Patient p where p.id = ?1")
    Optional<Patient> findForNurseCall(long id);

    List<Patient> findByPhoneInAndDischargedAtIsNull(List<String> phones);
    Optional<Patient> findByBedIdAndDischargedAtIsNull(Long bedId);
    @Query("select p from Patient p where p.dischargedAt is null and p.bed.room.wardId = ?1")
    List<Patient> findActiveInWard(String wardId);
}
