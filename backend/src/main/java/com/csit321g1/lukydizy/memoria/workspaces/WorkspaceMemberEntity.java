package com.csit321g1.lukydizy.memoria.workspaces;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

/** A collaborator invited to a workspace with VIEW or EDIT access. */
@Entity
@Table(name = "workspace_members", uniqueConstraints = @UniqueConstraint(columnNames = {"workspace_id", "user_id"}))
public class WorkspaceMemberEntity {

    @Id @GeneratedValue(strategy = GenerationType.UUID) private String id;
    @Column(name = "workspace_id", nullable = false) private String workspaceId;
    @Column(name = "user_id", nullable = false) private String userId;
    @Column(nullable = false, length = 10) private String permission;
    @Column(name = "created_at", nullable = false) private Instant createdAt;

    protected WorkspaceMemberEntity() {}

    WorkspaceMemberEntity(String workspaceId, String userId, String permission) {
        this.workspaceId = workspaceId;
        this.userId = userId;
        this.permission = permission;
        this.createdAt = Instant.now();
    }

    public String getWorkspaceId() { return workspaceId; }
    public String getUserId() { return userId; }
    public String getPermission() { return permission; }
    void setPermission(String permission) { this.permission = permission; }
}
