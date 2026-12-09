package com.csit321g1.lukydizy.memoria.attempts;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.csit321g1.lukydizy.memoria.attempts.QuizAttemptDto.AttemptResponse;
import com.csit321g1.lukydizy.memoria.quizzes.QuizEntity;
import com.csit321g1.lukydizy.memoria.quizzes.QuizRepository;
import com.csit321g1.lukydizy.memoria.shared.error.InvalidRequestException;
import com.csit321g1.lukydizy.memoria.shared.error.ResourceNotFoundException;
import com.csit321g1.lukydizy.memoria.shared.security.CurrentUser;
import com.csit321g1.lukydizy.memoria.users.UserRepository;

@Service
public class QuizAttemptService {

    private final QuizAttemptRepository attempts;
    private final QuizRepository quizzes;
    private final UserRepository users;

    /** Creates the service with its repositories. */
    public QuizAttemptService(QuizAttemptRepository attempts, QuizRepository quizzes, UserRepository users) {
        this.attempts = attempts;
        this.quizzes = quizzes;
        this.users = users;
    }

    /**
     * Saves a graded attempt for the logged-in user. Called by BE-06 after grading.
     * The quiz must belong to the same user; the attempt is stored as COMPLETED with the current time.
     */
    @Transactional
    public AttemptResponse create(String quizId, int score, int totalQuestions) {
        return create(quizId, score, totalQuestions, null);
    }

    @Transactional
    public AttemptResponse create(String quizId, int score, int totalQuestions, String answerDetails) {
        // Owner comes from the logged-in session, never from the request body.
        String userId = CurrentUser.id();
        // Reject impossible results, such as a score higher than the number of questions.
        if (totalQuestions < 1 || score < 0 || score > totalQuestions) {
            throw new InvalidRequestException("Score must be between 0 and the total number of questions.");
        }
        // The quiz must exist and belong to the same student; otherwise 404.
        QuizEntity quiz = quizzes.findByIdAndUser_Id(quizId, userId)
            .orElseThrow(() -> new ResourceNotFoundException("Quiz not found."));

        // A graded attempt is saved as COMPLETED with the current UTC time.
        QuizAttemptEntity attempt = new QuizAttemptEntity(
            users.getReferenceById(userId),
            quiz,
            score,
            totalQuestions,
            QuizAttemptEntity.Status.COMPLETED,
            LocalDateTime.now(ZoneOffset.UTC)
        );
        // INSERT into quiz_attempts, then convert the saved row to the JSON response.
        attempt.setAnswerDetails(answerDetails);
        return AttemptResponse.from(attempts.save(attempt));
    }

    /** Lists the logged-in user's finished attempts, newest first, optionally for one quiz. */
    @Transactional(readOnly = true)
    public List<AttemptResponse> list(String quizId) {
        return list(quizId, false);
    }

    /** Lists the logged-in user's attempts, optionally including IN_PROGRESS sessions. */
    @Transactional(readOnly = true)
    public List<AttemptResponse> list(String quizId, boolean includeInProgress) {
        String userId = CurrentUser.id();
        List<QuizAttemptEntity> found;
        if (quizId == null || quizId.isBlank()) {
            found = includeInProgress
                ? attempts.findByUser_IdOrderByCompletedAtDesc(userId)
                : attempts.findByUser_IdAndStatusNotOrderByCompletedAtDesc(userId, QuizAttemptEntity.Status.IN_PROGRESS);
        } else {
            found = includeInProgress
                ? attempts.findByUser_IdAndQuiz_IdOrderByCompletedAtDesc(userId, quizId)
                : attempts.findByUser_IdAndQuiz_IdAndStatusNotOrderByCompletedAtDesc(userId, quizId, QuizAttemptEntity.Status.IN_PROGRESS);
        }
        return found.stream().map(AttemptResponse::from).toList();
    }

    /** Returns one of the logged-in user's attempts. */
    @Transactional(readOnly = true)
    public AttemptResponse get(String id) {
        return AttemptResponse.from(findOwned(id));
    }

    /** Deletes one of the logged-in user's attempts. */
    @Transactional
    public void delete(String id) {
        // findOwned throws 404 first if the attempt is missing or belongs to someone else.
        attempts.delete(findOwned(id));
    }

    /** Finds an attempt owned by the logged-in user; another user's attempt is treated as missing. */
    private QuizAttemptEntity findOwned(String id) {
        // Searching by ID AND owner means another student's attempt is never found.
        return attempts.findByIdAndUser_Id(id, CurrentUser.id())
            .orElseThrow(() -> new ResourceNotFoundException("Attempt not found."));
    }
}
