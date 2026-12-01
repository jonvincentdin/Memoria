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

/** A view-only link anyone can open without signing in. Deleting the row revokes the link. */
@Entity
@Table(name = "public_links", uniqueConstraints = {
    @UniqueConstraint(columnNames = "token"),
    @UniqueConstraint(columnNames = {"resource_type", "resource_id"})
})
public class PublicLinkEntity {

    @Id @GeneratedValue(strategy = GenerationType.UUID) private String id;
    @Column(nullable = false, length = 64) private String token;
    @Column(name = "owner_id", nullable = false) private String ownerId;
    @Column(name = "resource_type", nullable = false, length = 20) private String resourceType;
    @Column(name = "resource_id", nullable = false) private String resourceId;
    @Column(name = "created_at", nullable = false) private LocalDateTime createdAt;

    protected PublicLinkEntity() {}

    PublicLinkEntity(String token, String ownerId, String resourceType, String resourceId) {
        this.token = token;
        this.ownerId = ownerId;
        this.resourceType = resourceType;
        this.resourceId = resourceId;
        this.createdAt = LocalDateTime.now(ZoneOffset.UTC);
    }

    public String getToken() { return token; }
    public String getOwnerId() { return ownerId; }
    public String getResourceType() { return resourceType; }
    public String getResourceId() { return resourceId; }
}
