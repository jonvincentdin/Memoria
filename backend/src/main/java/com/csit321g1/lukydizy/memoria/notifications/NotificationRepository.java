package com.csit321g1.lukydizy.memoria.notifications;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface NotificationRepository extends JpaRepository<NotificationEntity, String> {

    List<NotificationEntity> findTop100ByUser_IdOrderByCreatedAtDesc(String userId);

    List<NotificationEntity> findByUser_IdAndReadAtIsNull(String userId);

    Optional<NotificationEntity> findByIdAndUser_Id(String id, String userId);

    long countByUser_IdAndReadAtIsNull(String userId);
}
