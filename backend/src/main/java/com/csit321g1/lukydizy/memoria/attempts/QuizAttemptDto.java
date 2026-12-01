package com.csit321g1.lukydizy.memoria.attempts;

import java.time.LocalDateTime;
import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public final class QuizAttemptDto {

    private QuizAttemptDto() {
    }

    /** Attempt result returned to the frontend. */
    public record AttemptResponse(
        String id,
        String quizId,
        String quizTitle,
        int score,
        int totalQuestions,
        double percentage,
        QuizAttemptEntity.Status status,
        LocalDateTime completedAt,
        String answerDetails,
        String testMode,
        LocalDateTime startedAt,
        LocalDateTime deadline,
        boolean timedOut
    ) {
        /** Converts a saved attempt into a response. */
        public static AttemptResponse from(QuizAttemptEntity attempt) {
            double pct = attempt.getTotalQuestions() > 0
                ? 100.0 * attempt.getScore() / attempt.getTotalQuestions()
                : 0.0;
            return new AttemptResponse(
                attempt.getId(),
                attempt.getQuiz().getId(),
                attempt.getQuiz().getTitle(),
                attempt.getScore(),
                attempt.getTotalQuestions(),
                pct,
                attempt.getStatus(),
                attempt.getCompletedAt(),
                attempt.getAnswerDetails(),
                attempt.getTestMode() != null ? attempt.getTestMode() : "REVIEW",
                attempt.getStartedAt(),
                attempt.getDeadline(),
                attempt.getStatus() == QuizAttemptEntity.Status.TIMED_OUT
            );
        }
    }

    /** Request body for starting or resuming an attempt. */
    public record AttemptStartRequest(String testMode) {
    }

    /** Response returned when starting or saving an in-progress attempt. */
    public record AttemptStartResponse(
        String id,
        String quizId,
        String testMode,
        String quizMode,
        Integer timeLimitMinutes,
        LocalDateTime startedAt,
        LocalDateTime deadline,
        LocalDateTime serverNow,
        java.util.Map<String, Object> answers,
        List<String> flagged,
        List<String> questionOrder
    ) {
    }

    /** Request body for saving in-progress draft answers and flagged questions. */
    public record AttemptDraftRequest(
        java.util.Map<String, Object> answers,
        List<String> flagged
    ) {
    }

    /** Selected choices for a quiz; omitted questions are treated as unanswered. */
    public record AttemptSubmissionRequest(
        @NotNull(message = "Answers are required. Use an empty list for an unanswered quiz.")
        List<@Valid @NotNull(message = "Answer selections cannot be empty.") AnswerSelection> answers,
        String attemptId
    ) {
        public AttemptSubmissionRequest(List<AnswerSelection> answers) {
            this(answers, null);
        }

        /** Zero-based question and choice positions, matching the quiz's question data. */
        public record AnswerSelection(
            @NotNull(message = "Question index is required.")
            @Min(value = 0, message = "Question index cannot be negative.")
            Integer questionIndex,

            @Min(value = 0, message = "Choice index cannot be negative.")
            Integer choiceIndex,
            Object answer
        ) {
            public AnswerSelection(Integer questionIndex, Integer choiceIndex) { this(questionIndex, choiceIndex, null); }
        }
    }
}
