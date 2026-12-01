package com.csit321g1.lukydizy.memoria.workspaces;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

import jakarta.persistence.LockModeType;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

public interface WorkspaceRepository extends JpaRepository<WorkspaceEntity, String> {
    /** Row lock so concurrent saves to one workspace run one at a time. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select w from WorkspaceEntity w where w.id = :id")
    Optional<WorkspaceEntity> findForUpdate(String id);

    long countByOwnerIdAndExpiresAtAfter(String ownerId, Instant now);
    List<WorkspaceEntity> findByIdInAndExpiresAtAfterOrderByUpdatedAtDesc(Collection<String> ids, Instant now);
    List<WorkspaceEntity> findByOwnerId(String ownerId);
}
