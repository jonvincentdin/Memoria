package com.csit321g1.lukydizy.memoria.workspaces;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;

/** A note inside a workspace. Its version guards against overwriting someone else's save. */
@Entity
@Table(name = "workspace_notes", indexes = @Index(columnList = "workspace_id"))
public class WorkspaceNoteEntity {

    @Id @GeneratedValue(strategy = GenerationType.UUID) private String id;
    @Column(name = "workspace_id", nullable = false) private String workspaceId;
    @Column(nullable = false, length = 150) private String title;
    @Column(nullable = false, columnDefinition = "TEXT") private String content;
    @Column(nullable = false) private int version;
    @Column(name = "created_at", nullable = false) private Instant createdAt;
    @Column(name = "updated_at", nullable = false) private Instant updatedAt;

    protected WorkspaceNoteEntity() {}

    WorkspaceNoteEntity(String workspaceId, String title) {
        this.workspaceId = workspaceId;
        this.title = title;
        this.content = "";
        this.version = 1;
        this.createdAt = Instant.now();
        this.updatedAt = createdAt;
    }

    public String getId() { return id; }
    public String getWorkspaceId() { return workspaceId; }
    public String getTitle() { return title; }
    public String getContent() { return content; }
    public int getVersion() { return version; }
    public Instant getUpdatedAt() { return updatedAt; }

    void save(String title, String content) {
        this.title = title;
        this.content = content;
        this.version++;
        this.updatedAt = Instant.now();
    }
}
