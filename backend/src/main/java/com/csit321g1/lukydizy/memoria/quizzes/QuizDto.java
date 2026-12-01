package com.csit321g1.lukydizy.memoria.quizzes;

import java.time.LocalDateTime;
import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public final class QuizDto {

    private QuizDto() {
    }

    /**
     * One multiple-choice question, stored inside QuizEntity.questions as JSON.
     * A single correctIndex (0-3) means there is always exactly one correct choice.
     */
    public record QuizQuestion(
        @NotBlank(message = "Question text is required.")
        @Size(max = 1000, message = "Question text must be 1,000 characters or fewer.")
        String text,

        List<String> choices,
        Integer correctIndex,
        java.util.Map<String,Object> structured
    ) {
        public QuizQuestion(String text, List<String> choices, Integer correctIndex) { this(text, choices, correctIndex, null); }
    }
    /** Body for creating or updating a quiz. */
    public record QuizRequest(
        @NotBlank(message = "Title is required.")
        @Size(max = 150, message = "Title must be 150 characters or fewer.")
        String title,

        @NotBlank(message = "Mode is required.")
        @Pattern(
            regexp = "PRACTICE|QUIZ|PRACTICE_EXAM|MOCK_EXAM|TIMED_EXAM|MASTERY_TEST",
            message = "Mode must be PRACTICE, QUIZ, PRACTICE_EXAM, MOCK_EXAM, TIMED_EXAM, or MASTERY_TEST."
        )
        String mode,

        @NotNull(message = "Questions are required.")
        @Size(min = 1, max = 100, message = "A quiz needs 1 to 100 questions.")
        List<@Valid @NotNull(message = "Questions cannot be empty.") QuizQuestion> questions,

        @NotNull(message = "Reviewer IDs are required.")
        List<@NotBlank(message = "Reviewer IDs cannot be blank.") String> reviewerIds,

        @Min(value = 1, message = "Time limit must be at least 1 minute.")
        @Max(value = 300, message = "Time limit must be 300 minutes or fewer.")
        Integer timeLimitMinutes,

        java.util.Map<String, Object> configuration
    ) {
        public QuizRequest(String title, String mode, List<QuizQuestion> questions, List<String> reviewerIds) {
            this(title, mode, questions, reviewerIds, null, null);
        }
    }

    /** Quiz as the owner sees it (authoring view, includes the answers). */
    public record QuizResponse(
        String id,
        String title,
        String mode,
        List<QuizQuestion> questions,
        LocalDateTime createdAt,
        boolean hasAttempts,
        List<QuizReviewerDto.LinkedReviewer> reviewers,
        Integer timeLimitMinutes,
        java.util.Map<String, Object> configuration
    ) {
    }

    /** Student-facing quiz view without correct-answer keys. */
    public record QuizTakeResponse(
        String title,
        List<Question> questions,
        String mode,
        Integer timeLimitMinutes
    ) {
        public QuizTakeResponse(String title, List<Question> questions) {
            this(title, questions, null, null);
        }

        /** A question and its choices, with no correct-answer metadata. */
        public record Question(String text, List<String> choices) {
        }
    }
}
