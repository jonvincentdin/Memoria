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

/** A Memoria user invited to read a Book, even while its public link is off. */
@Entity
@Table(name = "book_members", uniqueConstraints = @UniqueConstraint(columnNames = {"book_id", "user_id"}))
public class BookMemberEntity {

    @Id @GeneratedValue(strategy = GenerationType.UUID) private String id;
    @Column(name = "book_id", nullable = false) private String bookId;
    @Column(name = "owner_id", nullable = false) private String ownerId;
    @Column(name = "user_id", nullable = false) private String userId;
    @Column(nullable = false, length = 10) private String permission;
    @Column(name = "allow_export", nullable = false) private boolean allowExport;
    @Column(name = "created_at", nullable = false) private LocalDateTime createdAt;

    protected BookMemberEntity() {}

    BookMemberEntity(String bookId, String ownerId, String userId) {
        this.bookId = bookId;
        this.ownerId = ownerId;
        this.userId = userId;
        this.permission = "VIEW";
        this.createdAt = LocalDateTime.now(ZoneOffset.UTC);
    }

    public String getId() { return id; }
    public String getBookId() { return bookId; }
    public String getOwnerId() { return ownerId; }
    public String getUserId() { return userId; }
    public String getPermission() { return permission; }
    public boolean isAllowExport() { return allowExport; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    void setAllowExport(boolean allowExport) { this.allowExport = allowExport; }
}
