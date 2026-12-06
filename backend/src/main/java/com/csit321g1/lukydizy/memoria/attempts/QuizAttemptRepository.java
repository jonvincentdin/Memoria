package com.csit321g1.lukydizy.memoria.attempts;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

public interface QuizAttemptRepository extends JpaRepository<QuizAttemptEntity, String> {

    /** Finds an attempt only if it belongs to the given user. */
    Optional<QuizAttemptEntity> findByIdAndUser_Id(String id, String userId);

    /** Lists a user's attempts, newest first. */
    List<QuizAttemptEntity> findByUser_IdOrderByCompletedAtDesc(String userId);

    /** Lists a user's finished attempts (excluding IN_PROGRESS), newest first. */
    List<QuizAttemptEntity> findByUser_IdAndStatusNotOrderByCompletedAtDesc(String userId, QuizAttemptEntity.Status status);

    /** Lists a user's attempts for one quiz, newest first. */
    List<QuizAttemptEntity> findByUser_IdAndQuiz_IdOrderByCompletedAtDesc(String userId, String quizId);

    /** Lists a user's finished attempts for one quiz (excluding IN_PROGRESS), newest first. */
    List<QuizAttemptEntity> findByUser_IdAndQuiz_IdAndStatusNotOrderByCompletedAtDesc(String userId, String quizId, QuizAttemptEntity.Status status);

    /** Finds an active IN_PROGRESS attempt for a user, quiz, and session mode. */
    Optional<QuizAttemptEntity> findFirstByUser_IdAndQuiz_IdAndTestModeAndStatusOrderByStartedAtDesc(
        String userId,
        String quizId,
        String testMode,
        QuizAttemptEntity.Status status
    );

    /** True once anyone has finished the quiz (status other than the given one, IN_PROGRESS); locks its questions and blocks deletion. */
    boolean existsByQuiz_IdAndStatusNot(String quizId, QuizAttemptEntity.Status status);

    /** Removes a quiz's unfinished drafts so the quiz itself can be deleted. */
    void deleteByQuiz_IdAndStatus(String quizId, QuizAttemptEntity.Status status);

}
