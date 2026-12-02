package com.infuretro.server.repo;

import com.infuretro.server.domain.TelemetrySample;
import java.time.Instant;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SampleRepo extends JpaRepository<TelemetrySample, TelemetrySample.Key> {
    List<TelemetrySample> findByInfusionIdAndTsAfterOrderByTsAsc(Long infusionId, Instant after);
}
