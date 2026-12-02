package com.infuretro.server.repo;

import com.infuretro.server.domain.Pole;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PoleRepo extends JpaRepository<Pole, String> {
    Optional<Pole> findByBedId(Long bedId);
    List<Pole> findByOnlineTrue();
    List<Pole> findByWardIdOrderById(String wardId);
}
