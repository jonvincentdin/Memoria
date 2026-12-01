package com.csit321g1.lukydizy.memoria.workspaces;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface WorkspaceNoteRepository extends JpaRepository<WorkspaceNoteEntity, String> {
    List<WorkspaceNoteEntity> findByWorkspaceIdOrderByUpdatedAtAscIdAsc(String workspaceId);
    Optional<WorkspaceNoteEntity> findByIdAndWorkspaceId(String id, String workspaceId);
    long countByWorkspaceId(String workspaceId);
    void deleteByWorkspaceId(String workspaceId);
}
