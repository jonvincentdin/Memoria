package com.csit321g1.lukydizy.memoria.revisions;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface ResourceRevisionRepository extends JpaRepository<ResourceRevisionEntity, String> {

    List<ResourceRevisionEntity> findByOwnerIdAndResourceTypeAndResourceIdOrderByCreatedAtDesc(
        String ownerId,
        String resourceType,
        String resourceId
    );

    Optional<ResourceRevisionEntity> findFirstByOwnerIdAndResourceTypeAndResourceIdOrderByCreatedAtDesc(
        String ownerId,
        String resourceType,
        String resourceId
    );

    Optional<ResourceRevisionEntity> findByIdAndOwnerId(String id, String ownerId);

    void deleteByOwnerIdAndResourceTypeAndResourceId(String ownerId, String resourceType, String resourceId);

    void deleteByOwnerId(String ownerId);
}
