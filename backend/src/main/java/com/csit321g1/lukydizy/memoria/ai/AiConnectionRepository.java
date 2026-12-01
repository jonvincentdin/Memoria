package com.csit321g1.lukydizy.memoria.ai;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface AiConnectionRepository extends JpaRepository<AiConnectionEntity, String> {
    List<AiConnectionEntity> findByUserIdOrderByUpdatedAtDesc(String userId);
    Optional<AiConnectionEntity> findByIdAndUserId(String id, String userId);
    long countByUserId(String userId);
    void deleteByUserId(String userId);
}
