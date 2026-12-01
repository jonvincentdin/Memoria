package com.csit321g1.lukydizy.memoria.auth;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface AccountTokenRepository extends JpaRepository<AccountTokenEntity, String> {
    Optional<AccountTokenEntity> findByTokenHashAndPurpose(String tokenHash, String purpose);
    List<AccountTokenEntity> findByUserIdAndPurposeOrderByCreatedAtDesc(String userId, String purpose);
    void deleteByUserId(String userId);
}
