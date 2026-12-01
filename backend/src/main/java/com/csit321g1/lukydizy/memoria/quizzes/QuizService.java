package com.csit321g1.lukydizy.memoria.quizzes;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.csit321g1.lukydizy.memoria.attempts.QuizAttemptDto.AttemptResponse;
import com.csit321g1.lukydizy.memoria.attempts.QuizAttemptDto.AttemptSubmissionRequest;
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
        QuizEntity quiz = quizzes.save(new QuizEntity(
            users.getReferenceById(userId),
            request.title().trim(),
            request.mode(),
            toJson(request.questions()),
            LocalDateTime.now(ZoneOffset.UTC)
        ));
        selected.forEach(reviewer -> quizReviewers.save(new QuizReviewerEntity(quiz, reviewer)));
        return toResponse(quiz);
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
        return new QuizTakeResponse(quiz.getTitle(), questions);
    }

    /** Grades and saves an attempt atomically; omitted questions count as incorrect. */
    @Transactional
    public AttemptResponse submit(String id, AttemptSubmissionRequest request) {
        QuizEntity quiz = findOwned(id, CurrentUser.id());
        List<QuizQuestion> questions = fromJson(quiz.getQuestions());
        if (questions.isEmpty()) {
            throw new InvalidRequestException("This quiz has no questions to grade.");
        }
        if (request == null || request.answers() == null) {
            throw new InvalidRequestException("Answers are required. Use an empty list for an unanswered quiz.");
        }

        Set<Integer> answeredQuestions = new LinkedHashSet<>();
        java.util.Map<String,Object> details = new java.util.LinkedHashMap<>();
        for (int i = 0; i < questions.size(); i++) {
            java.util.Map<String,Object> detail = new java.util.LinkedHashMap<>();
            detail.put("given",null); detail.put("correct",false);
            details.put(StructuredQuizGrader.id(questions.get(i),i),detail);
        }
        int score = 0;
        for (AttemptSubmissionRequest.AnswerSelection answer : request.answers()) {
            int questionIndex = answer.questionIndex();
            if (questionIndex < 0 || questionIndex >= questions.size()) throw new InvalidRequestException("Question index " + questionIndex + " does not exist.");
            if (!answeredQuestions.add(questionIndex)) throw new InvalidRequestException("Question " + questionIndex + " has more than one answer.");
            QuizQuestion question = questions.get(questionIndex);
            Object given = answer.answer() != null ? answer.answer() : answer.choiceIndex();
            if (question.structured() == null && (!(given instanceof Number value) || value.intValue() < 0 || value.intValue() >= question.choices().size())) throw new InvalidRequestException("Choice index does not exist for question " + questionIndex + ".");
            boolean correct = StructuredQuizGrader.correct(question,given);
            if (correct) score++;
            java.util.Map<String,Object> detail = new java.util.LinkedHashMap<>();
            detail.put("given",given); detail.put("correct",correct);
            details.put(StructuredQuizGrader.id(question,questionIndex),detail);
        }
        AttemptResponse saved = attemptService.create(id,score,questions.size(),mapper.writeValueAsString(details));
        int pct = (int) Math.round(saved.percentage());
        notifications.notify(
            CurrentUser.id(),
            "QUIZ_COMPLETED",
            "Quiz completed: " + quiz.getTitle(),
            "You scored " + saved.score() + "/" + saved.totalQuestions() + " (" + pct + "%). Open to review your answers.",
            "/quizzes/" + quiz.getId() + "/results?attempt=" + saved.id()
        );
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
        if (questionsChanged && attempts.existsByQuiz_Id(id)) {
            throw new ResourceInUseException(
                "This quiz already has attempts, so its questions can't be changed. You can still edit the title."
            );
        }
        quiz.setTitle(request.title().trim());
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
        if (attempts.existsByQuiz_Id(id)) {
            throw new ResourceInUseException("This quiz has attempts and can't be deleted.");
        }
        quizReviewers.deleteAll(quizReviewers.findByQuiz_Id(id));
        quizzes.delete(quiz);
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

    /** Builds the API response, including linked reviewers and the read-only flag. */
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
            attempts.existsByQuiz_Id(quiz.getId()),
            linked
        );
    }
}
