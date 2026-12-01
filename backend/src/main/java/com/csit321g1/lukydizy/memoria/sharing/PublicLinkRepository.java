package com.csit321g1.lukydizy.memoria.sharing;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface PublicLinkRepository extends JpaRepository<PublicLinkEntity, String> {
    Optional<PublicLinkEntity> findByToken(String token);
    Optional<PublicLinkEntity> findByResourceTypeAndResourceId(String resourceType, String resourceId);
    void deleteByOwnerId(String ownerId);
}
