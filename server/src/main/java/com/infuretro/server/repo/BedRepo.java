package com.infuretro.server.repo;

import com.infuretro.server.domain.Bed;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface BedRepo extends JpaRepository<Bed, Long> {
    @Query("select b from Bed b where b.room.wardId = ?1 order by b.room.name, b.position")
    List<Bed> findByWard(String wardId);
}
