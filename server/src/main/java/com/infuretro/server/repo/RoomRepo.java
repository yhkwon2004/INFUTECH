package com.infuretro.server.repo;

import com.infuretro.server.domain.Room;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RoomRepo extends JpaRepository<Room, Long> {
    List<Room> findByWardIdOrderByName(String wardId);
}
