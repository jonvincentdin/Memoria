package com.csit321g1.lukydizy.memoria.attempts;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;

import com.csit321g1.lukydizy.memoria.quizzes.QuizEntity;
import com.csit321g1.lukydizy.memoria.users.UserEntity;

/**
 * QuizAttempt table from the ERD (AttemptID, UserID, QuizID, Score, TotalQuestions, Status, CompletedAt).
 * Stores only the result summary; there is no AttemptAnswer table in Increment 1.
 */
@Entity
@Table(name = "quiz_attempts")
public class QuizAttemptEntity {

    /** Status of a quiz attempt: IN_PROGRESS while taking, COMPLETED when submitted on time, TIMED_OUT when server deadline elapsed. */
    public enum Status {
        IN_PROGRESS,
        COMPLETED,
        TIMED_OUT
    }

    // Primary key (AttemptID), generated as a UUID.
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @Column(name = "attempt_id", nullable = false, updatable = false)
    private String id;

    // FK to users (UserID): the student who took the quiz. Deleting the user deletes their attempts.
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private UserEntity user;

    // FK to quizzes (QuizID). Deleting the quiz deletes its attempts.
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "quiz_id", nullable = false)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private QuizEntity quiz;

    // Number of correct answers.
    @Column(nullable = false)
    private int score;

    // Number of questions in the quiz when it was taken.
    @Column(name = "total_questions", nullable = false)
    private int totalQuestions;

    // Saved as text, e.g. "COMPLETED".
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private Status status;

    // When the attempt was graded (UTC); null while IN_PROGRESS.
    @Column(name = "completed_at")
    private LocalDateTime completedAt;

    // Session mode: REVIEW or EXAM.
    @Column(name = "test_mode", length = 20)
    private String testMode;

    // When an attempt was started on the server (UTC).
    @Column(name = "started_at")
    private LocalDateTime startedAt;

    // Server-enforced submission deadline (UTC) for timed attempts; null when untimed.
    @Column(name = "deadline")
    private LocalDateTime deadline;

    // Saved in-progress answers JSON (questionId -> answer) for resume and timeout grading.
    @Column(name = "draft_answers", columnDefinition = "TEXT")
    private String draftAnswers;

    // Saved flagged question IDs JSON array.
    @Column(name = "flagged", columnDefinition = "TEXT")
    private String flagged;

    // Saved question ID order JSON array.
    @Column(name = "question_order", columnDefinition = "TEXT")
    private String questionOrder;

    @Column(name = "answer_details", columnDefinition = "TEXT")
    private String answerDetails;

    public String getAnswerDetails() { return answerDetails; }
    public void setAnswerDetails(String answerDetails) { this.answerDetails = answerDetails; }

    public String getTestMode() { return testMode; }
    public void setTestMode(String testMode) { this.testMode = testMode; }

    public LocalDateTime getStartedAt() { return startedAt; }
    public void setStartedAt(LocalDateTime startedAt) { this.startedAt = startedAt; }

    public LocalDateTime getDeadline() { return deadline; }
    public void setDeadline(LocalDateTime deadline) { this.deadline = deadline; }

    public String getDraftAnswers() { return draftAnswers; }
    public void setDraftAnswers(String draftAnswers) { this.draftAnswers = draftAnswers; }

    public String getFlagged() { return flagged; }
    public void setFlagged(String flagged) { this.flagged = flagged; }

    public String getQuestionOrder() { return questionOrder; }
    public void setQuestionOrder(String questionOrder) { this.questionOrder = questionOrder; }

    public void setScore(int score) { this.score = score; }
    public void setTotalQuestions(int totalQuestions) { this.totalQuestions = totalQuestions; }
    public void setStatus(Status status) { this.status = status; }
    public void setCompletedAt(LocalDateTime completedAt) { this.completedAt = completedAt; }

    /** Creates an empty attempt for persistence. */
    public QuizAttemptEntity() {
    }

    /** Creates an attempt result for the given user and quiz. */
    public QuizAttemptEntity(
        UserEntity user,
        QuizEntity quiz,
        int score,
        int totalQuestions,
        Status status,
        LocalDateTime completedAt
    ) {
        this.user = user;
        this.quiz = quiz;
        this.score = score;
        this.totalQuestions = totalQuestions;
        this.status = status;
        this.completedAt = completedAt;
    }

    public String getId() {
        return id;
    }

    public UserEntity getUser() {
        return user;
    }

    public QuizEntity getQuiz() {
        return quiz;
    }

    public int getScore() {
        return score;
    }

    public int getTotalQuestions() {
        return totalQuestions;
    }

    public Status getStatus() {
        return status;
    }

    public LocalDateTime getCompletedAt() {
        return completedAt;
    }
}
