package com.infuretro.server.repo;

import com.infuretro.server.domain.InfusionRecord;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RecordRepo extends JpaRepository<InfusionRecord, Long> {
    List<InfusionRecord> findByInfusionIdOrderByTsAsc(Long infusionId);
}
