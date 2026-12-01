package com.csit321g1.lukydizy.memoria.integrations;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface IntegrationConnectionRepository extends JpaRepository<IntegrationConnectionEntity, String> {
    List<IntegrationConnectionEntity> findByUserId(String userId);
    Optional<IntegrationConnectionEntity> findByUserIdAndProvider(String userId, String provider);
    void deleteByUserId(String userId);
}
