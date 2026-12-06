package com.csit321g1.lukydizy.memoria.quizzes;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.csit321g1.lukydizy.memoria.attempts.QuizAttemptDto.AttemptDraftRequest;
import com.csit321g1.lukydizy.memoria.attempts.QuizAttemptDto.AttemptResponse;
import com.csit321g1.lukydizy.memoria.attempts.QuizAttemptDto.AttemptStartRequest;
import com.csit321g1.lukydizy.memoria.attempts.QuizAttemptDto.AttemptStartResponse;
import com.csit321g1.lukydizy.memoria.attempts.QuizAttemptDto.AttemptSubmissionRequest;
import com.csit321g1.lukydizy.memoria.attempts.QuizAttemptEntity;
import com.csit321g1.lukydizy.memoria.attempts.QuizAttemptRepository;
import com.csit321g1.lukydizy.memoria.attempts.QuizAttemptService;
import com.csit321g1.lukydizy.memoria.notifications.NotificationService;
import com.csit321g1.lukydizy.memoria.quizzes.QuizDto.QuizQuestion;
import com.csit321g1.lukydizy.memoria.quizzes.QuizDto.QuizRequest;
import com.csit321g1.lukydizy.memoria.quizzes.QuizDto.QuizResponse;
import com.csit321g1.lukydizy.memoria.quizzes.QuizDto.QuizTakeResponse;
import com.csit321g1.lukydizy.memoria.quizzes.QuizReviewerDto.LinkedReviewer;
import com.csit321g1.lukydizy.memoria.reviewers.ReviewerEntity;
import com.csit321g1.lukydizy.memoria.reviewers.ReviewerRepository;
import com.csit321g1.lukydizy.memoria.shared.error.InvalidRequestException;
import com.csit321g1.lukydizy.memoria.shared.error.ResourceInUseException;
import com.csit321g1.lukydizy.memoria.shared.error.ResourceNotFoundException;
import com.csit321g1.lukydizy.memoria.shared.security.CurrentUser;
import com.csit321g1.lukydizy.memoria.users.UserRepository;

import tools.jackson.databind.ObjectMapper;

/**
 * Create, read, update, and delete quizzes for the logged-in student.
 * Every lookup is filtered by owner, so another student's quiz returns 404.
 */
@Service
public class QuizService {

    // Field injection keeps the existing constructor stable; shares grant non-owners access.
    @org.springframework.beans.factory.annotation.Autowired
    private com.csit321g1.lukydizy.memoria.sharing.ResourceShareRepository shares;


    private final QuizRepository quizzes;
    private final QuizReviewerRepository quizReviewers;
    private final ReviewerRepository reviewers;
    private final QuizAttemptRepository attempts;
    private final QuizAttemptService attemptService;
    private final UserRepository users;
    private final NotificationService notifications;
    // Spring Boot's JSON mapper (Jackson 3), used to store questions as text.
    private final ObjectMapper mapper;

    public QuizService(
        QuizRepository quizzes,
        QuizReviewerRepository quizReviewers,
        ReviewerRepository reviewers,
        QuizAttemptRepository attempts,
        QuizAttemptService attemptService,
        UserRepository users,
        NotificationService notifications,
        ObjectMapper mapper
    ) {
        this.quizzes = quizzes;
        this.quizReviewers = quizReviewers;
        this.reviewers = reviewers;
        this.attempts = attempts;
        this.attemptService = attemptService;
        this.users = users;
        this.notifications = notifications;
        this.mapper = mapper;
    }

    /** Saves the quiz and its reviewer links in one transaction: all or nothing. */
    @Transactional
    public QuizResponse create(QuizRequest request) {
        String userId = CurrentUser.id();
        StructuredQuizGrader.validate(request.questions());
        List<ReviewerEntity> selected = findOwnedReviewers(request.reviewerIds(), userId);
        QuizEntity quiz = new QuizEntity(
            users.getReferenceById(userId),
            request.title().trim(),
            request.mode(),
            toJson(request.questions()),
            LocalDateTime.now(ZoneOffset.UTC)
        );
        Integer resolvedLimit = resolveTimeLimitMinutes(request.mode(), request.timeLimitMinutes(), request.configuration(), request.questions().size());
        quiz.setTimeLimitMinutes(resolvedLimit);
        quiz.setConfiguration(writeConfigJson(request.configuration(), resolvedLimit));
        quiz = quizzes.save(quiz);
        QuizEntity savedQuiz = quiz;
        selected.forEach(reviewer -> quizReviewers.save(new QuizReviewerEntity(savedQuiz, reviewer)));
        return toResponse(savedQuiz);
    }

    /** Lists the student's quizzes, newest first. */
    @Transactional(readOnly = true)
    public List<QuizResponse> list() {
        return quizzes.findByUser_IdOrderByCreatedAtDesc(CurrentUser.id()).stream()
            .map(this::toResponse)
            .toList();
    }

    /** One quiz with its questions and answers (owner only). */
    @Transactional(readOnly = true)
    public QuizResponse get(String id) {
        return toResponse(findAccessible(id, CurrentUser.id(), false));
    }

    /** Returns the owner's student-facing quiz view without answer keys. */
    @Transactional(readOnly = true)
    public QuizTakeResponse take(String id) {
        QuizEntity quiz = findOwned(id, CurrentUser.id());
        List<QuizTakeResponse.Question> questions = fromJson(quiz.getQuestions()).stream()
            .map(question -> new QuizTakeResponse.Question(question.text(), question.choices()))
            .toList();
        return new QuizTakeResponse(quiz.getTitle(), questions, quiz.getMode(), quiz.getTimeLimitMinutes());
    }

    /** Starts or resumes an in-progress attempt with server-enforced timing for timed exam modes. */
    @Transactional
    public AttemptStartResponse startAttempt(String id, AttemptStartRequest request) {
        String userId = CurrentUser.id();
        QuizEntity quiz = findOwned(id, userId);
        List<QuizQuestion> questions = fromJson(quiz.getQuestions());
        if (questions.isEmpty()) {
            throw new InvalidRequestException("This quiz has no questions.");
        }
        String testMode = resolveTestMode(request == null ? null : request.testMode(), quiz.getMode());
        // Databases store microseconds; truncate so the deadline sent now matches the one returned after a reload.
        LocalDateTime now = LocalDateTime.now(ZoneOffset.UTC).truncatedTo(ChronoUnit.MICROS);

        QuizAttemptEntity existing = attempts
            .findFirstByUser_IdAndQuiz_IdAndTestModeAndStatusOrderByStartedAtDesc(
                userId, id, testMode, QuizAttemptEntity.Status.IN_PROGRESS
            )
            .orElse(null);

        if (existing != null) {
            if (existing.getDeadline() != null && now.isAfter(existing.getDeadline())) {
                finalizeAttemptFromDraft(existing, questions, existing.getDeadline(), QuizAttemptEntity.Status.TIMED_OUT);
            } else {
                return toStartResponse(existing, quiz, now);
            }
        }

        List<String> order = new ArrayList<>();
        for (int i = 0; i < questions.size(); i++) {
            order.add(StructuredQuizGrader.id(questions.get(i), i));
        }
        Map<String, Object> config = readConfigJson(quiz.getConfiguration());
        if (Boolean.TRUE.equals(config.get("randomizeQuestions"))) {
            Collections.shuffle(order);
        }

        Integer limitMinutes = effectiveExamTimeLimit(quiz, testMode, questions.size());
        LocalDateTime deadline = limitMinutes != null ? now.plusMinutes(limitMinutes) : null;

        QuizAttemptEntity attempt = new QuizAttemptEntity(
            users.getReferenceById(userId),
            quiz,
            0,
            questions.size(),
            QuizAttemptEntity.Status.IN_PROGRESS,
            null
        );
        attempt.setTestMode(testMode);
        attempt.setStartedAt(now);
        attempt.setDeadline(deadline);
        attempt.setDraftAnswers(mapper.writeValueAsString(Map.of()));
        attempt.setFlagged(mapper.writeValueAsString(List.of()));
        attempt.setQuestionOrder(mapper.writeValueAsString(order));
        attempt = attempts.save(attempt);
        return toStartResponse(attempt, quiz, now);
    }

    /** Saves in-progress answers and flagged questions while enforcing any server deadline. */
    @Transactional
    public AttemptStartResponse saveAttemptDraft(String id, String attemptId, AttemptDraftRequest request) {
        String userId = CurrentUser.id();
        QuizEntity quiz = findOwned(id, userId);
        QuizAttemptEntity attempt = attempts.findByIdAndUser_Id(attemptId, userId)
            .filter(found -> found.getQuiz().getId().equals(id))
            .orElseThrow(() -> new ResourceNotFoundException("Attempt not found."));
        if (attempt.getStatus() != QuizAttemptEntity.Status.IN_PROGRESS) {
            throw new InvalidRequestException("This attempt has already been submitted.");
        }
        LocalDateTime now = LocalDateTime.now(ZoneOffset.UTC);
        if (attempt.getDeadline() != null && now.isAfter(attempt.getDeadline())) {
            throw new InvalidRequestException("Time limit expired. Your saved answers are locked for grading.");
        }
        if (request != null) {
            if (request.answers() != null) {
                attempt.setDraftAnswers(mapper.writeValueAsString(request.answers()));
            }
            if (request.flagged() != null) {
                attempt.setFlagged(mapper.writeValueAsString(request.flagged()));
            }
        }
        attempt = attempts.save(attempt);
        return toStartResponse(attempt, quiz, now);
    }

    /** Grades and saves an attempt atomically; enforces server deadlines for timed attempts. */
    @Transactional
    public AttemptResponse submit(String id, AttemptSubmissionRequest request) {
        String userId = CurrentUser.id();
        QuizEntity quiz = findOwned(id, userId);
        List<QuizQuestion> questions = fromJson(quiz.getQuestions());
        if (questions.isEmpty()) {
            throw new InvalidRequestException("This quiz has no questions to grade.");
        }
        if (request == null || request.answers() == null) {
            throw new InvalidRequestException("Answers are required. Use an empty list for an unanswered quiz.");
        }

        if (request.attemptId() != null && !request.attemptId().isBlank()) {
            QuizAttemptEntity attempt = attempts.findByIdAndUser_Id(request.attemptId(), userId)
                .filter(found -> found.getQuiz().getId().equals(id))
                .orElseThrow(() -> new ResourceNotFoundException("Attempt not found."));
            if (attempt.getStatus() != QuizAttemptEntity.Status.IN_PROGRESS) {
                return AttemptResponse.from(attempt);
            }
            LocalDateTime now = LocalDateTime.now(ZoneOffset.UTC);
            boolean pastDeadline = attempt.getDeadline() != null && now.isAfter(attempt.getDeadline());
            boolean pastGrace = attempt.getDeadline() != null && now.isAfter(attempt.getDeadline().plusSeconds(5));
            if (pastGrace) {
                return finalizeAttemptFromDraft(attempt, questions, attempt.getDeadline(), QuizAttemptEntity.Status.TIMED_OUT);
            }
            GradedResult graded = gradeSelections(questions, request.answers());
            attempt.setScore(graded.score());
            attempt.setTotalQuestions(questions.size());
            attempt.setAnswerDetails(mapper.writeValueAsString(graded.details()));
            attempt.setStatus(pastDeadline ? QuizAttemptEntity.Status.TIMED_OUT : QuizAttemptEntity.Status.COMPLETED);
            attempt.setCompletedAt(pastDeadline ? attempt.getDeadline() : now);
            AttemptResponse saved = AttemptResponse.from(attempts.save(attempt));
            notifyQuizResult(userId, quiz, saved);
            return saved;
        }

        GradedResult graded = gradeSelections(questions, request.answers());
        AttemptResponse saved = attemptService.create(id, graded.score(), questions.size(), mapper.writeValueAsString(graded.details()));
        notifyQuizResult(userId, quiz, saved);
        return saved;
    }
    /**
     * Updates title, questions, and reviewer links.
     * Once the quiz has attempts, only the title and reviewers may change.
     */
    @Transactional
    public QuizResponse update(String id, QuizRequest request) {
        QuizEntity quiz = findAccessible(id, CurrentUser.id(), true);
        // Linked reviewers must belong to the quiz owner, even when an editor saves.
        String userId = quiz.getUser().getId();
        StructuredQuizGrader.validate(request.questions());
        List<ReviewerEntity> selected = findOwnedReviewers(request.reviewerIds(), userId);

        boolean questionsChanged = !request.questions().equals(fromJson(quiz.getQuestions()));
        if (questionsChanged && hasFinishedAttempts(id)) {
            throw new ResourceInUseException(
                "This quiz already has attempts, so its questions can't be changed. You can still edit the title."
            );
        }
        quiz.setTitle(request.title().trim());
        quiz.setMode(request.mode());
        Integer resolvedLimit = resolveTimeLimitMinutes(request.mode(), request.timeLimitMinutes(), request.configuration(), request.questions().size());
        quiz.setTimeLimitMinutes(resolvedLimit);
        if (request.configuration() != null || resolvedLimit != null) {
            quiz.setConfiguration(writeConfigJson(request.configuration(), resolvedLimit));
        }
        quiz.setQuestions(toJson(request.questions()));

        // Keep links that are still selected, remove the rest, add the new ones.
        // Deleting everything and re-adding fails: Hibernate inserts before it deletes, causing a duplicate key.
        Set<String> selectedIds = new LinkedHashSet<>(request.reviewerIds());
        Set<String> keptIds = new LinkedHashSet<>();
        List<QuizReviewerEntity> toRemove = new ArrayList<>();
        for (QuizReviewerEntity link : quizReviewers.findByQuiz_Id(id)) {
            String reviewerId = link.getReviewer().getId();
            if (selectedIds.contains(reviewerId)) {
                keptIds.add(reviewerId);
            } else {
                toRemove.add(link);
            }
        }
        quizReviewers.deleteAll(toRemove);
        selected.stream()
            .filter(reviewer -> !keptIds.contains(reviewer.getId()))
            .forEach(reviewer -> quizReviewers.save(new QuizReviewerEntity(quiz, reviewer)));
        return toResponse(quiz);
    }

    /** Deletes a quiz and its reviewer links. Blocked once the quiz has attempts. */
    @Transactional
    public void delete(String id) {
        QuizEntity quiz = findOwned(id, CurrentUser.id());
        if (hasFinishedAttempts(id)) {
            throw new ResourceInUseException("This quiz has attempts and can't be deleted.");
        }
        attempts.deleteByQuiz_IdAndStatus(id, QuizAttemptEntity.Status.IN_PROGRESS);
        quizReviewers.deleteAll(quizReviewers.findByQuiz_Id(id));
        quizzes.delete(quiz);
    }

    // The player saves an IN_PROGRESS draft as soon as a quiz opens; only finished attempts lock it.
    private boolean hasFinishedAttempts(String quizId) {
        return attempts.existsByQuiz_IdAndStatusNot(quizId, QuizAttemptEntity.Status.IN_PROGRESS);
    }


    /** Loads a quiz the user owns, or one shared with them (edit=true requires EDIT access); otherwise 404. */
    private QuizEntity findAccessible(String id, String userId, boolean edit) {
        return quizzes.findById(id)
            .filter(item -> item.getUser().getId().equals(userId)
                || shares.hasAccess("QUIZ", id, userId, edit))
            .orElseThrow(() -> new ResourceNotFoundException("Quiz not found."));
    }

    /** Loads a quiz only if the user owns it; otherwise 404 (we don't reveal that it exists). */
    private QuizEntity findOwned(String id, String userId) {
        return quizzes.findByIdAndUser_Id(id, userId)
            .orElseThrow(() -> new ResourceNotFoundException("Quiz not found."));
    }

    /** Loads the selected reviewers, rejecting any that are missing or belong to someone else. */
    private List<ReviewerEntity> findOwnedReviewers(List<String> reviewerIds, String userId) {
        Set<String> uniqueIds = new LinkedHashSet<>(reviewerIds);
        List<ReviewerEntity> found = reviewers.findByIdInAndUser_Id(uniqueIds, userId);
        if (found.size() != uniqueIds.size()) {
            Set<String> foundIds = new LinkedHashSet<>();
            found.forEach(reviewer -> foundIds.add(reviewer.getId()));
            List<String> invalidIds = uniqueIds.stream().filter(rid -> !foundIds.contains(rid)).toList();
            throw new InvalidRequestException(
                "These reviewers do not exist or are not yours: " + String.join(", ", invalidIds)
            );
        }
        return found;
    }

    /** Questions list -> JSON text for the database. */
    private String toJson(List<QuizQuestion> questions) {
        return mapper.writeValueAsString(questions);
    }

    /** JSON text from the database -> questions list. Older rows may be null. */
    private List<QuizQuestion> fromJson(String json) {
        return json == null ? List.of() : List.of(mapper.readValue(json, QuizQuestion[].class));
    }

    /** Builds the API response, including linked reviewers, mode config, and the read-only flag. */
    private QuizResponse toResponse(QuizEntity quiz) {
        List<LinkedReviewer> linked = quizReviewers.findByQuiz_Id(quiz.getId()).stream()
            .map(link -> new LinkedReviewer(link.getReviewer().getId(), link.getReviewer().getTitle()))
            .toList();
        return new QuizResponse(
            quiz.getId(),
            quiz.getTitle(),
            quiz.getMode(),
            fromJson(quiz.getQuestions()),
            quiz.getCreatedAt(),
            hasFinishedAttempts(quiz.getId()),
            linked,
            quiz.getTimeLimitMinutes(),
            readConfigJson(quiz.getConfiguration())
        );
    }

    private record GradedResult(int score, Map<String, Object> details) {}

    private GradedResult gradeSelections(List<QuizQuestion> questions, List<AttemptSubmissionRequest.AnswerSelection> selections) {
        Set<Integer> answeredQuestions = new LinkedHashSet<>();
        Map<String, Object> details = new LinkedHashMap<>();
        for (int i = 0; i < questions.size(); i++) {
            Map<String, Object> detail = new LinkedHashMap<>();
            detail.put("given", null);
            detail.put("correct", false);
            details.put(StructuredQuizGrader.id(questions.get(i), i), detail);
        }
        int score = 0;
        for (AttemptSubmissionRequest.AnswerSelection answer : selections) {
            int questionIndex = answer.questionIndex();
            if (questionIndex < 0 || questionIndex >= questions.size()) {
                throw new InvalidRequestException("Question index " + questionIndex + " does not exist.");
            }
            if (!answeredQuestions.add(questionIndex)) {
                throw new InvalidRequestException("Question " + questionIndex + " has more than one answer.");
            }
            QuizQuestion question = questions.get(questionIndex);
            Object given = answer.answer() != null ? answer.answer() : answer.choiceIndex();
            if (question.structured() == null && (!(given instanceof Number value) || value.intValue() < 0 || value.intValue() >= question.choices().size())) {
                throw new InvalidRequestException("Choice index does not exist for question " + questionIndex + ".");
            }
            boolean correct = StructuredQuizGrader.correct(question, given);
            if (correct) score++;
            Map<String, Object> detail = new LinkedHashMap<>();
            detail.put("given", given);
            detail.put("correct", correct);
            details.put(StructuredQuizGrader.id(question, questionIndex), detail);
        }
        return new GradedResult(score, details);
    }

    private AttemptResponse finalizeAttemptFromDraft(
        QuizAttemptEntity attempt,
        List<QuizQuestion> questions,
        LocalDateTime completedAt,
        QuizAttemptEntity.Status finalStatus
    ) {
        Map<String, Object> savedAnswers = readMapJson(attempt.getDraftAnswers());
        Map<String, Object> details = new LinkedHashMap<>();
        int score = 0;
        for (int i = 0; i < questions.size(); i++) {
            QuizQuestion question = questions.get(i);
            String qid = StructuredQuizGrader.id(question, i);
            Object given = savedAnswers.get(qid);
            boolean correct = given != null && StructuredQuizGrader.correct(question, given);
            if (correct) score++;
            Map<String, Object> detail = new LinkedHashMap<>();
            detail.put("given", given);
            detail.put("correct", correct);
            details.put(qid, detail);
        }
        attempt.setScore(score);
        attempt.setTotalQuestions(questions.size());
        attempt.setAnswerDetails(mapper.writeValueAsString(details));
        attempt.setStatus(finalStatus);
        attempt.setCompletedAt(completedAt);
        AttemptResponse saved = AttemptResponse.from(attempts.save(attempt));
        notifyQuizResult(attempt.getUser().getId(), attempt.getQuiz(), saved);
        return saved;
    }

    private void notifyQuizResult(String userId, QuizEntity quiz, AttemptResponse result) {
        int pct = (int) Math.round(result.percentage());
        String type = result.timedOut() ? "QUIZ_TIMED_OUT" : "QUIZ_COMPLETED";
        String title = (result.timedOut() ? "Timed exam finished: " : "Quiz completed: ") + quiz.getTitle();
        String message = "You scored " + result.score() + "/" + result.totalQuestions() + " (" + pct + "%). Open to review your answers.";
        String href = "/quizzes/" + quiz.getId() + "/results?attempt=" + result.id();
        notifications.notify(userId, type, title, message, href);
    }

    private AttemptStartResponse toStartResponse(QuizAttemptEntity attempt, QuizEntity quiz, LocalDateTime serverNow) {
        return new AttemptStartResponse(
            attempt.getId(),
            quiz.getId(),
            attempt.getTestMode() != null ? attempt.getTestMode() : "REVIEW",
            quiz.getMode(),
            quiz.getTimeLimitMinutes(),
            attempt.getStartedAt(),
            attempt.getDeadline(),
            serverNow,
            readMapJson(attempt.getDraftAnswers()),
            readStringListJson(attempt.getFlagged()),
            readStringListJson(attempt.getQuestionOrder())
        );
    }

    private static String resolveTestMode(String requested, String quizMode) {
        if (requested != null && !requested.isBlank()) {
            return "EXAM".equalsIgnoreCase(requested.trim()) ? "EXAM" : "REVIEW";
        }
        if ("TIMED_EXAM".equals(quizMode) || "MOCK_EXAM".equals(quizMode)) {
            return "EXAM";
        }
        return "REVIEW";
    }

    private static Integer resolveTimeLimitMinutes(String mode, Integer explicitLimit, Map<String, Object> config, int questionCount) {
        Integer candidate = explicitLimit;
        if (candidate == null && config != null && config.get("timeLimitMinutes") instanceof Number value) {
            int parsed = value.intValue();
            if (parsed >= 1 && parsed <= 300) candidate = parsed;
        }
        if (candidate == null && "TIMED_EXAM".equals(mode)) {
            return Math.max(1, Math.min(300, questionCount));
        }
        return candidate;
    }

    private static Integer effectiveExamTimeLimit(QuizEntity quiz, String testMode, int questionCount) {
        if (!"EXAM".equals(testMode)) {
            return null;
        }
        if (quiz.getTimeLimitMinutes() != null && quiz.getTimeLimitMinutes() > 0) {
            return quiz.getTimeLimitMinutes();
        }
        if ("TIMED_EXAM".equals(quiz.getMode())) {
            return Math.max(1, Math.min(300, questionCount));
        }
        return null;
    }

    private String writeConfigJson(Map<String, Object> configuration, Integer resolvedLimit) {
        if (configuration == null && resolvedLimit == null) return null;
        Map<String, Object> copy = configuration != null ? new LinkedHashMap<>(configuration) : new LinkedHashMap<>();
        if (resolvedLimit != null) {
            copy.put("timeLimitMinutes", resolvedLimit);
        }
        return mapper.writeValueAsString(copy);
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> readConfigJson(String json) {
        if (json == null || json.isBlank()) return Map.of();
        try {
            return mapper.readValue(json, LinkedHashMap.class);
        } catch (RuntimeException ignored) {
            return Map.of();
        }
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> readMapJson(String json) {
        if (json == null || json.isBlank()) return Map.of();
        try {
            return mapper.readValue(json, LinkedHashMap.class);
        } catch (RuntimeException ignored) {
            return Map.of();
        }
    }

    private List<String> readStringListJson(String json) {
        if (json == null || json.isBlank()) return List.of();
        try {
            return List.of(mapper.readValue(json, String[].class));
        } catch (RuntimeException ignored) {
            return List.of();
        }
    }
}
