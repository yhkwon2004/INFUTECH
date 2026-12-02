package com.infuretro.server.repo;

import com.infuretro.server.domain.Alert;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface AlertRepo extends JpaRepository<Alert, Long> {
    boolean existsByDeviceEventId(String deviceEventId);

    @Query("select a from Alert a where a.status = 'OPEN' and a.type = ?1 and ((?2 is null and a.infusionId is null) or a.infusionId = ?2) and ((?3 is null and a.poleId is null) or a.poleId = ?3)")
    Optional<Alert> findOpen(Alert.Type type, Long infusionId, String poleId);

    @Query("select a from Alert a where a.wardId = ?1 and a.status = 'OPEN' order by a.severity, a.createdAt desc")
    List<Alert> findOpenInWard(String wardId);

    @Query("select a from Alert a where a.wardId = ?1 and a.createdAt >= ?2 order by a.createdAt desc")
    List<Alert> findSince(String wardId, Instant since);

    @Query("select a from Alert a where a.status = 'OPEN' and a.severity = 'EMERGENCY' and a.nextNotifyAt <= ?1")
    List<Alert> findDueForRenotify(Instant now);

    List<Alert> findByPatientIdOrderByCreatedAtDesc(Long patientId);
    List<Alert> findByInfusionIdAndStatus(Long infusionId, Alert.Status status);
}
