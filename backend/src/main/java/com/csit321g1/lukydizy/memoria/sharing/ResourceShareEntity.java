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

/** Access to one note, study guide or quiz granted by its owner to another Memoria user. */
@Entity
@Table(name = "resource_shares", uniqueConstraints = @UniqueConstraint(columnNames = {"resource_type", "resource_id", "grantee_id"}))
public class ResourceShareEntity {

    @Id @GeneratedValue(strategy = GenerationType.UUID) private String id;
    @Column(name = "owner_id", nullable = false) private String ownerId;
    @Column(name = "resource_type", nullable = false, length = 20) private String resourceType;
    @Column(name = "resource_id", nullable = false) private String resourceId;
    @Column(name = "grantee_id", nullable = false) private String granteeId;
    @Column(nullable = false, length = 10) private String permission;
    @Column(name = "created_at", nullable = false) private LocalDateTime createdAt;

    protected ResourceShareEntity() {}

    ResourceShareEntity(String ownerId, String resourceType, String resourceId, String granteeId, String permission) {
        this.ownerId = ownerId;
        this.resourceType = resourceType;
        this.resourceId = resourceId;
        this.granteeId = granteeId;
        this.permission = permission;
        this.createdAt = LocalDateTime.now(ZoneOffset.UTC);
    }

    public String getId() { return id; }
    public String getOwnerId() { return ownerId; }
    public String getResourceType() { return resourceType; }
    public String getResourceId() { return resourceId; }
    public String getGranteeId() { return granteeId; }
    public String getPermission() { return permission; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    void setPermission(String permission) { this.permission = permission; }
}
