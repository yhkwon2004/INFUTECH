package com.infuretro.server.repo;

import com.infuretro.server.domain.Infusion;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface InfusionRepo extends JpaRepository<Infusion, Long> {
    @Query("select i from Infusion i where i.poleId = ?1 and i.channel = ?2 and i.status in ('PRESCRIBED','RUNNING','PAUSED')")
    Optional<Infusion> findActive(String poleId, int channel);

    @Query("select i from Infusion i where i.patient.id = ?1 and i.status in ('PRESCRIBED','RUNNING','PAUSED') order by i.channel")
    List<Infusion> findActiveByPatient(Long patientId);

    @Query("select i from Infusion i where i.patient.id in ?1 and i.status in ('PRESCRIBED','RUNNING','PAUSED') order by i.channel")
    List<Infusion> findActiveByPatients(Collection<Long> patientIds);

    @Query("select i from Infusion i where i.status = 'RUNNING'")
    List<Infusion> findRunning();

    @Query("select count(i) from Infusion i, Pole p where p.id = i.poleId and p.wardId = ?1 and i.status = 'COMPLETED' and i.endedAt > ?2")
    long countCompletedInWard(String wardId, java.time.Instant since);

    List<Infusion> findByPatientIdOrderByPrescribedAtDesc(Long patientId);
}
