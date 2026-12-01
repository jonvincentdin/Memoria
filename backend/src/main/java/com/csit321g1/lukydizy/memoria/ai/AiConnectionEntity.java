package com.csit321g1.lukydizy.memoria.ai;

import java.time.LocalDateTime;
import java.time.ZoneOffset;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Index;
import jakarta.persistence.Table;

/** A user's personal AI provider key. The key is stored encrypted and never returned. */
@Entity
@Table(name = "ai_connections", indexes = @Index(columnList = "user_id"))
public class AiConnectionEntity {

    @Id @GeneratedValue(strategy = GenerationType.UUID) private String id;
    @Column(name = "user_id", nullable = false) private String userId;
    @Column(nullable = false, length = 20) private String provider;
    @Column(length = 60) private String label;
    @Column(length = 100) private String model;
    @Column(name = "encrypted_key", nullable = false, columnDefinition = "TEXT") private String encryptedKey;
    @Column(name = "key_hint", length = 8) private String keyHint;
    @Column(name = "created_at", nullable = false) private LocalDateTime createdAt;
    @Column(name = "updated_at", nullable = false) private LocalDateTime updatedAt;

    protected AiConnectionEntity() {}

    AiConnectionEntity(String userId, AiProvider provider, String label, String model, String encryptedKey, String keyHint) {
        this.userId = userId;
        this.provider = provider.name();
        this.label = label;
        this.model = model;
        this.encryptedKey = encryptedKey;
        this.keyHint = keyHint;
        this.createdAt = LocalDateTime.now(ZoneOffset.UTC);
        this.updatedAt = createdAt;
    }

    public String getId() { return id; }
    public String getUserId() { return userId; }
    public AiProvider getProvider() { return AiProvider.valueOf(provider); }
    public String getLabel() { return label; }
    public String getModel() { return model; }
    String getEncryptedKey() { return encryptedKey; }
    public String getKeyHint() { return keyHint; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
}
