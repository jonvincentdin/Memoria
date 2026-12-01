package com.csit321g1.lukydizy.memoria.workspaces;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface WorkspaceMemberRepository extends JpaRepository<WorkspaceMemberEntity, String> {
    List<WorkspaceMemberEntity> findByWorkspaceId(String workspaceId);
    List<WorkspaceMemberEntity> findByUserId(String userId);
    Optional<WorkspaceMemberEntity> findByWorkspaceIdAndUserId(String workspaceId, String userId);
    long countByWorkspaceId(String workspaceId);
    void deleteByWorkspaceId(String workspaceId);
    void deleteByUserId(String userId);
}
