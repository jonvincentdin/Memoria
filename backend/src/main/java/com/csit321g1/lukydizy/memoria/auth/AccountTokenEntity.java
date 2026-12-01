package com.csit321g1.lukydizy.memoria.auth;

import java.time.LocalDateTime;
import java.time.ZoneOffset;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;

/** One-time email verification code or password reset link. Only a SHA-256 hash of the secret is stored. */
@Entity
@Table(name = "account_tokens", indexes = {
    @Index(columnList = "user_id,purpose"),
    @Index(columnList = "token_hash")
})
public class AccountTokenEntity {

    public enum Purpose { VERIFY_EMAIL, RESET_PASSWORD }

    @Id @GeneratedValue(strategy = GenerationType.UUID) private String id;
    @Column(name = "user_id", nullable = false) private String userId;
    @Column(nullable = false, length = 20) private String purpose;
    @Column(name = "token_hash", nullable = false, length = 64) private String tokenHash;
    @Column(name = "expires_at", nullable = false) private LocalDateTime expiresAt;
    @Column(name = "used_at") private LocalDateTime usedAt;
    @Column(nullable = false) private int attempts;
    @Column(name = "created_at", nullable = false) private LocalDateTime createdAt;

    protected AccountTokenEntity() {}

    AccountTokenEntity(String userId, Purpose purpose, String tokenHash, LocalDateTime expiresAt) {
        this.userId = userId;
        this.purpose = purpose.name();
        this.tokenHash = tokenHash;
        this.expiresAt = expiresAt;
        this.createdAt = LocalDateTime.now(ZoneOffset.UTC);
    }

    public String getUserId() { return userId; }
    public String getTokenHash() { return tokenHash; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public int getAttempts() { return attempts; }

    /** True while the token is unused and not yet expired. */
    boolean usable() { return usedAt == null && expiresAt.isAfter(LocalDateTime.now(ZoneOffset.UTC)); }
    void markUsed() { usedAt = LocalDateTime.now(ZoneOffset.UTC); }
    void recordAttempt() { attempts++; }
    /** Test hook: pretend the token was issued earlier. */
    void backdate(long seconds) { createdAt = createdAt.minusSeconds(seconds); expiresAt = expiresAt.minusSeconds(seconds); }
}
