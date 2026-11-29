package com.csit321g1.lukydizy.memoria.workbench;

import jakarta.persistence.*;
import java.time.LocalDateTime;

/** User-owned preferences and UI documents supplement the retained study entities. */
@Entity
@Table(name = "workbench_records", indexes = @Index(columnList = "owner_id,kind"))
public class WorkbenchRecord {
    @Id @GeneratedValue(strategy = GenerationType.UUID) private String id;
    @Column(name = "owner_id", nullable = false) private String ownerId;
    @Column(nullable = false, length = 40) private String kind;
    @Column(nullable = false, columnDefinition = "TEXT") private String content;
    @Column(nullable = false) private LocalDateTime createdAt;
    @Column(nullable = false) private LocalDateTime updatedAt;
    protected WorkbenchRecord() {}
    WorkbenchRecord(String ownerId, String kind, String content) { this.ownerId = ownerId; this.kind = kind; this.content = content; this.createdAt = LocalDateTime.now(java.time.ZoneOffset.UTC); this.updatedAt = this.createdAt; }
    public String getId() { return id; }
    public String getContent() { return content; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    void update(String content) { this.content = content; this.updatedAt = LocalDateTime.now(java.time.ZoneOffset.UTC); }
}
