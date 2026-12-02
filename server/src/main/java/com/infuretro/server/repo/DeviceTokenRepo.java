package com.infuretro.server.repo;

import com.infuretro.server.domain.DeviceToken;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DeviceTokenRepo extends JpaRepository<DeviceToken, String> {
    List<DeviceToken> findByPatientId(Long patientId);
    List<DeviceToken> findByNurseId(Long nurseId);
}
