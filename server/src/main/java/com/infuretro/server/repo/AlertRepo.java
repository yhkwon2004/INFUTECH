package com.infuretro.server.repo;

import com.infuretro.server.domain.Alert;
import jakarta.persistence.LockModeType;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface AlertRepo extends JpaRepository<Alert, Long> {
    boolean existsByDeviceEventId(String deviceEventId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select a from Alert a where a.id = ?1")
    Optional<Alert> findForUpdate(long id);

    @Query("select a from Alert a where a.status = 'OPEN' and a.type = ?1 and ((?2 is null and a.infusionId is null) or a.infusionId = ?2) and ((?3 is null and a.poleId is null) or a.poleId = ?3)")
    Optional<Alert> findOpen(Alert.Type type, Long infusionId, String poleId);

    // 폴대가 없거나 재배정된 침상도 있으므로 호출은 병동과 환자로 구분한다.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<Alert> findFirstByPatientIdAndWardIdAndTypeAndStatusOrderByCreatedAtDesc(
            Long patientId, String wardId, Alert.Type type, Alert.Status status);

    @Query("select a from Alert a where a.wardId = ?1 and a.status = 'OPEN' order by a.severity, a.createdAt desc")
    List<Alert> findOpenInWard(String wardId);

    @Query("select a from Alert a where a.wardId = ?1 and a.createdAt >= ?2 order by a.createdAt desc")
    List<Alert> findSince(String wardId, Instant since);

    @Query("select a from Alert a where a.status = 'OPEN' and a.severity = 'EMERGENCY' and a.nextNotifyAt <= ?1")
    List<Alert> findDueForRenotify(Instant now);

    List<Alert> findByPatientIdOrderByCreatedAtDesc(Long patientId);
    List<Alert> findByInfusionIdAndStatus(Long infusionId, Alert.Status status);
}
