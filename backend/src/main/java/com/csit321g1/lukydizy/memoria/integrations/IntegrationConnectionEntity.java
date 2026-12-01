package com.csit321g1.lukydizy.memoria.integrations;

import java.time.LocalDateTime;
import java.time.ZoneOffset;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

/** One user's authorized Google Drive or Notion account. Tokens are stored encrypted. */
@Entity
@Table(name = "integration_connections", uniqueConstraints = @UniqueConstraint(columnNames = {"user_id", "provider"}))
public class IntegrationConnectionEntity {

    @Id @GeneratedValue(strategy = GenerationType.UUID) private String id;
    @Column(name = "user_id", nullable = false) private String userId;
    @Column(nullable = false, length = 20) private String provider;
    @Column(name = "access_token", nullable = false, columnDefinition = "TEXT") private String accessToken;
    @Column(name = "refresh_token", columnDefinition = "TEXT") private String refreshToken;
    @Column(name = "expires_at") private LocalDateTime expiresAt;
    @Column(name = "account_label", length = 254) private String accountLabel;
    @Column(name = "created_at", nullable = false) private LocalDateTime createdAt;
    @Column(name = "updated_at", nullable = false) private LocalDateTime updatedAt;

    protected IntegrationConnectionEntity() {}

    IntegrationConnectionEntity(String userId, String provider) {
        this.userId = userId;
        this.provider = provider;
        this.createdAt = LocalDateTime.now(ZoneOffset.UTC);
    }

    public String getUserId() { return userId; }
    public String getProvider() { return provider; }
    String getAccessToken() { return accessToken; }
    String getRefreshToken() { return refreshToken; }
    LocalDateTime getExpiresAt() { return expiresAt; }
    public String getAccountLabel() { return accountLabel; }

    /** Stores encrypted tokens; a null refresh token keeps the previous one (Google only sends it on first consent). */
    void update(String encryptedAccess, String encryptedRefresh, LocalDateTime expiresAt, String accountLabel) {
        this.accessToken = encryptedAccess;
        if (encryptedRefresh != null) this.refreshToken = encryptedRefresh;
        this.expiresAt = expiresAt;
        if (accountLabel != null) this.accountLabel = accountLabel;
        this.updatedAt = LocalDateTime.now(ZoneOffset.UTC);
    }
}
