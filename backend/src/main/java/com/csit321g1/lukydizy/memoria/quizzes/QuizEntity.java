package com.csit321g1.lukydizy.memoria.quizzes;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import com.csit321g1.lukydizy.memoria.users.UserEntity;

/**
 * Quiz table from the ERD (QuizID, UserID, Title, Mode, Questions, CreatedAt).
 * Minimal version so BE-03 and BE-05 compile; BE-04 extends this class instead of creating a second one.
 */
@Entity
@Table(name = "quizzes")
public class QuizEntity {

    // Primary key (QuizID), generated as a UUID.
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "quiz_id", nullable = false, updatable = false)
    private String id;

    // FK to users (UserID): the quiz owner. Deleting the user deletes their quizzes.
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private UserEntity user;

    @Column(nullable = false, length = 150)
    private String title;

    @Column(nullable = false, length = 50)
    private String mode;

    // Optional server-enforced exam time limit in minutes (used by TIMED_EXAM and timed exam modes).
    @Column(name = "time_limit_minutes")
    private Integer timeLimitMinutes;

    // Optional mode/configuration JSON (difficulty, randomization, feedback, etc.).
    @Column(name = "configuration", columnDefinition = "TEXT")
    private String configuration;

    // Questions stored as text; BE-04 decides the exact format.
    @Column(columnDefinition = "TEXT")
    private String questions;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    /** Creates an empty quiz for persistence. */
    public QuizEntity() {
    }

    /** Creates a quiz owned by the given user. */
    public QuizEntity(UserEntity user, String title, String mode, String questions, LocalDateTime createdAt) {
        this.user = user;
        this.title = title;
        this.mode = mode;
        this.questions = questions;
        this.createdAt = createdAt;
    }

    public String getId() {
        return id;
    }

    public UserEntity getUser() {
        return user;
    }

    public String getTitle() {
        return title;
    }

    public String getMode() {
        return mode;
    }

    public void setMode(String mode) {
        this.mode = mode;
    }

    public Integer getTimeLimitMinutes() {
        return timeLimitMinutes;
    }

    public void setTimeLimitMinutes(Integer timeLimitMinutes) {
        this.timeLimitMinutes = timeLimitMinutes;
    }

    public String getConfiguration() {
        return configuration;
    }

    public void setConfiguration(String configuration) {
        this.configuration = configuration;
    }

    public String getQuestions() {
        return questions;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    /** Changes the title. Allowed even after the quiz has attempts. */
    public void setTitle(String title) {
        this.title = title;
    }

    /** Replaces the questions JSON. QuizService blocks this once the quiz has attempts. */
    public void setQuestions(String questions) {
        this.questions = questions;
    }

}
