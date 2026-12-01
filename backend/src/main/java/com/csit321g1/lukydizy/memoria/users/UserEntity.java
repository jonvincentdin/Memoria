package com.csit321g1.lukydizy.memoria.users;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;

import com.fasterxml.jackson.annotation.JsonProperty;

@Entity
@Table(name = "users", uniqueConstraints = {
    @UniqueConstraint(name = "uk_users_email", columnNames = "email")
})
public class UserEntity {

    // Primary key (UserID), generated as a UUID.
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "user_id", nullable = false, updatable = false)
    private String id;

    // Set once when the account is created; never updated.
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(nullable = false, length = 120)
    private String name;

    // Email must be unique (see uk_users_email on the table).
    @Column(nullable = false, length = 254)
    private String email;

    // BCrypt hash only; the plain password is never stored.
    @Column(name = "password_hash", nullable = false)
    private String passwordHash;

    // Null for accounts created before verification existed or while email delivery is off.
    @Column(name = "verification_required")
    private Boolean verificationRequired;

    @Column(name = "email_verified_at")
    private LocalDateTime emailVerifiedAt;

    /** Creates an empty user for persistence. */
    public UserEntity() {
    }

    /** Creates a user with the supplied profile and creation time. */
    public UserEntity(String name, String email, String passwordHash, LocalDateTime createdAt) {
        this.name = name;
        this.email = email;
        this.passwordHash = passwordHash;
        this.createdAt = createdAt;
    }

    /** Sets the user ID. */
    public void setId(String id) {
        this.id = id;
    }

    /** Sets the creation time. */
    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    /** Sets the user's name. */
    public void setName(String name) {
        this.name = name;
    }

    /** Sets the user's email address. */
    public void setEmail(String email) {
        this.email = email;
    }

    /** Sets the stored password hash. */
    public void setPasswordHash(String passwordHash) {
        this.passwordHash = passwordHash;
    }

    /** Returns the user ID. */
    public String getId() {
        return id;
    }

    /** Returns the creation time. */
    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    /** Returns the user's name. */
    public String getName() {
        return name;
    }

    /** Returns the user's email address. */
    public String getEmail() {
        return email;
    }

    /** Marks that this account must confirm its email before signing in. */
    public void setVerificationRequired(Boolean verificationRequired) {
        this.verificationRequired = verificationRequired;
    }

    /** Records when the email address was confirmed. */
    public void setEmailVerifiedAt(LocalDateTime emailVerifiedAt) {
        this.emailVerifiedAt = emailVerifiedAt;
    }

    /** Returns when the email address was confirmed, or null. */
    public LocalDateTime getEmailVerifiedAt() {
        return emailVerifiedAt;
    }

    /** True when sign-in must wait for email verification. */
    public boolean needsVerification() {
        return Boolean.TRUE.equals(verificationRequired) && emailVerifiedAt == null;
    }

    /** Defines the write-only password hash property. */
    // Accepted in requests but never sent back in JSON responses.
    @JsonProperty(access = JsonProperty.Access.WRITE_ONLY)
    public String getPasswordHash() {
        return passwordHash;
    }
}
