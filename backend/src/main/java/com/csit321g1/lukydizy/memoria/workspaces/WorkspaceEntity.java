package com.csit321g1.lukydizy.memoria.workspaces;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;

/** A temporary shared space (three days) where invited people edit notes together. */
@Entity
@Table(name = "workspaces", indexes = @Index(columnList = "owner_id"))
public class WorkspaceEntity {

    @Id @GeneratedValue(strategy = GenerationType.UUID) private String id;
    @Column(name = "owner_id", nullable = false) private String ownerId;
    @Column(nullable = false, length = 150) private String title;
    @Column(name = "expires_at", nullable = false) private Instant expiresAt;
    /** Bumped on every change; clients poll with If-None-Match to skip unchanged reads. */
    @Column(nullable = false) private long version;
    @Column(name = "created_at", nullable = false) private Instant createdAt;
    @Column(name = "updated_at", nullable = false) private Instant updatedAt;

    protected WorkspaceEntity() {}

    WorkspaceEntity(String ownerId, String title, Instant expiresAt) {
        this.ownerId = ownerId;
        this.title = title;
        this.expiresAt = expiresAt;
        this.version = 1;
        this.createdAt = Instant.now();
        this.updatedAt = createdAt;
    }

    public String getId() { return id; }
    public String getOwnerId() { return ownerId; }
    public String getTitle() { return title; }
    public Instant getExpiresAt() { return expiresAt; }
    public long getVersion() { return version; }
    public Instant getUpdatedAt() { return updatedAt; }
    boolean expired() { return !expiresAt.isAfter(Instant.now()); }
    void setTitle(String title) { this.title = title; }
    void bump() { version++; updatedAt = Instant.now(); }
    /** Test hook. */
    void setExpiresAt(Instant expiresAt) { this.expiresAt = expiresAt; }
}
