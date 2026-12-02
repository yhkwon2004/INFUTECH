package com.infuretro.server.repo;

import com.infuretro.server.domain.SocialAccount;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SocialAccountRepo extends JpaRepository<SocialAccount, Long> {
    Optional<SocialAccount> findByProviderAndSubject(SocialAccount.Provider provider, String subject);
    List<SocialAccount> findByNurseId(Long nurseId);
    List<SocialAccount> findByPatientId(Long patientId);
    Optional<SocialAccount> findByProviderAndNurseId(SocialAccount.Provider provider, Long nurseId);
    Optional<SocialAccount> findByProviderAndPatientId(SocialAccount.Provider provider, Long patientId);
}
