package com.csit321g1.lukydizy.memoria.sharing;

import java.time.LocalDateTime;
import java.time.ZoneOffset;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

/**
 * Server-side publishing state for a Book (a workbench shareCollection record).
 * The password hash lives only here, never in the client-writable workbench document.
 */
@Entity
@Table(name = "book_shares", uniqueConstraints = {@UniqueConstraint(columnNames = "book_id"), @UniqueConstraint(columnNames = "slug")})
public class BookShareEntity {

    @Id @GeneratedValue(strategy = GenerationType.UUID) private String id;
    @Column(name = "book_id", nullable = false) private String bookId;
    @Column(name = "owner_id", nullable = false) private String ownerId;
    @Column(nullable = false, length = 64) private String slug;
    @Column(nullable = false) private boolean published;
    @Column(name = "password_hash") private String passwordHash;
    @Column(name = "expires_at") private LocalDateTime expiresAt;
    @Column(name = "allow_export", nullable = false) private boolean allowExport;
    @Column(name = "updated_at", nullable = false) private LocalDateTime updatedAt;

    protected BookShareEntity() {}

    BookShareEntity(String bookId, String ownerId, String slug) {
        this.bookId = bookId;
        this.ownerId = ownerId;
        this.slug = slug;
        this.allowExport = true;
        touch();
    }

    void touch() { updatedAt = LocalDateTime.now(ZoneOffset.UTC); }

    public String getBookId() { return bookId; }
    public String getOwnerId() { return ownerId; }
    public String getSlug() { return slug; }
    public boolean isPublished() { return published; }
    String getPasswordHash() { return passwordHash; }
    public LocalDateTime getExpiresAt() { return expiresAt; }
    public boolean isAllowExport() { return allowExport; }
    boolean expired() { return expiresAt != null && !expiresAt.isAfter(LocalDateTime.now(ZoneOffset.UTC)); }

    void setPublished(boolean published) { this.published = published; }
    void setPasswordHash(String passwordHash) { this.passwordHash = passwordHash; }
    void setExpiresAt(LocalDateTime expiresAt) { this.expiresAt = expiresAt; }
    void setAllowExport(boolean allowExport) { this.allowExport = allowExport; }
}
