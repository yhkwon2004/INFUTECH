package com.infuretro.server.repo;

import com.infuretro.server.domain.Pole;
import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface PoleRepo extends JpaRepository<Pole, String> {
    // 여러 HTTPS 요청이 동시에 와도 같은 폴대는 직전 트랜잭션이 끝난 뒤 채널을 읽는다.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Pole p where p.id = ?1")
    Optional<Pole> findForTelemetry(String id);

    Optional<Pole> findByBedId(Long bedId);
    List<Pole> findByOnlineTrue();
    List<Pole> findByWardIdOrderById(String wardId);
}
