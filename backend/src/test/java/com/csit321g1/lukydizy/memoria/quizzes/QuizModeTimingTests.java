package com.csit321g1.lukydizy.memoria.quizzes;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import com.csit321g1.lukydizy.memoria.attempts.QuizAttemptEntity;
import com.csit321g1.lukydizy.memoria.attempts.QuizAttemptRepository;
import com.csit321g1.lukydizy.memoria.users.UserEntity;
import com.csit321g1.lukydizy.memoria.users.UserRepository;

import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class QuizModeTimingTests {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private UserRepository users;
    @Autowired private QuizAttemptRepository attempts;

    private String ownerId;

    @BeforeEach
    void setUp() {
        jdbc.update("DELETE FROM quiz_attempts");
        jdbc.update("DELETE FROM quiz_reviewers");
        jdbc.update("DELETE FROM quizzes");
        jdbc.update("DELETE FROM users");
        LocalDateTime now = LocalDateTime.now(ZoneOffset.UTC);
        ownerId = users.save(new UserEntity("Student", "student@example.com", "hash", now)).getId();
    }

    @Test
    void allFiveApprovedQuizModesPersistWithConfiguration() throws Exception {
        for (String mode : List.of("QUIZ", "PRACTICE_EXAM", "MOCK_EXAM", "TIMED_EXAM", "MASTERY_TEST")) {
            String payload = objectMapper.writeValueAsString(Map.of(
                "title", mode + " Sample",
                "mode", mode,
                "timeLimitMinutes", mode.equals("TIMED_EXAM") ? 20 : 10,
                "configuration", Map.of("difficulty", "HARD", "randomizeQuestions", false),
                "reviewerIds", List.of(),
                "questions", List.of(Map.of(
                    "text", "Capital of France?",
                    "choices", List.of("Paris", "Lyon", "Nice", "Marseille"),
                    "correctIndex", 0,
                    "structured", Map.of(
                        "id", "q-1",
                        "type", "multiple_choice",
                        "question", "Capital of France?",
                        "choices", List.of("Paris", "Lyon", "Nice", "Marseille"),
                        "answer", 0
                    )
                ))
            ));

            String response = mockMvc.perform(post("/api/quizzes").with(user(ownerId)).with(csrf())
                    .contentType("application/json").content(payload))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.mode").value(mode))
                .andExpect(jsonPath("$.timeLimitMinutes").value(mode.equals("TIMED_EXAM") ? 20 : 10))
                .andExpect(jsonPath("$.configuration.difficulty").value("HARD"))
                .andReturn().getResponse().getContentAsString();

            String id = objectMapper.readTree(response).get("id").asText();
            mockMvc.perform(get("/api/quizzes/{id}/take", id).with(user(ownerId)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mode").value(mode));
        }
    }

    @Test
    void timedExamEnforcesServerDeadlineAndRejectsLateEditsAndTamperedSubmission() throws Exception {
        String createPayload = objectMapper.writeValueAsString(Map.of(
            "title", "Timed Midterm",
            "mode", "TIMED_EXAM",
            "timeLimitMinutes", 15,
            "reviewerIds", List.of(),
            "questions", List.of(
                Map.of(
                    "text", "2 + 2 = ?",
                    "choices", List.of("3", "4", "5", "6"),
                    "correctIndex", 1,
                    "structured", Map.of(
                        "id", "q-1",
                        "type", "multiple_choice",
                        "question", "2 + 2 = ?",
                        "choices", List.of("3", "4", "5", "6"),
                        "answer", 1
                    )
                ),
                Map.of(
                    "text", "Water boils at 100C at sea level.",
                    "structured", Map.of(
                        "id", "q-2",
                        "type", "true_false",
                        "question", "Water boils at 100C at sea level.",
                        "answer", true
                    )
                )
            )
        ));

        String quizJson = mockMvc.perform(post("/api/quizzes").with(user(ownerId)).with(csrf())
                .contentType("application/json").content(createPayload))
            .andExpect(status().isCreated())
            .andReturn().getResponse().getContentAsString();
        String quizId = objectMapper.readTree(quizJson).get("id").asText();

        // Start timed exam attempt -> server assigns deadline and serverNow.
        String startJson = mockMvc.perform(post("/api/quizzes/{id}/attempts/start", quizId)
                .with(user(ownerId)).with(csrf())
                .contentType("application/json").content("{\"testMode\":\"exam\"}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.testMode").value("EXAM"))
            .andExpect(jsonPath("$.quizMode").value("TIMED_EXAM"))
            .andExpect(jsonPath("$.timeLimitMinutes").value(15))
            .andExpect(jsonPath("$.deadline").exists())
            .andExpect(jsonPath("$.serverNow").exists())
            .andReturn().getResponse().getContentAsString();
        String attemptId = objectMapper.readTree(startJson).get("id").asText();
        String firstDeadline = objectMapper.readTree(startJson).get("deadline").asText();

        // Reloading / starting again returns the exact same attempt and original server deadline.
        mockMvc.perform(post("/api/quizzes/{id}/attempts/start", quizId)
                .with(user(ownerId)).with(csrf())
                .contentType("application/json").content("{\"testMode\":\"exam\"}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.id").value(attemptId))
            .andExpect(jsonPath("$.deadline").value(firstDeadline));

        // Save 1 correct answer before deadline.
        mockMvc.perform(patch("/api/quizzes/{id}/attempts/{attemptId}", quizId, attemptId)
                .with(user(ownerId)).with(csrf())
                .contentType("application/json")
                .content(objectMapper.writeValueAsString(Map.of(
                    "answers", Map.of("q-1", 1),
                    "flagged", List.of("q-2")
                ))))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.answers.q-1").value(1));

        // Simulate server time passing beyond deadline + grace window.
        QuizAttemptEntity entity = attempts.findById(attemptId).orElseThrow();
        entity.setDeadline(LocalDateTime.now(ZoneOffset.UTC).minusSeconds(30));
        attempts.save(entity);

        // Draft mutation after deadline is rejected by the server.
        mockMvc.perform(patch("/api/quizzes/{id}/attempts/{attemptId}", quizId, attemptId)
                .with(user(ownerId)).with(csrf())
                .contentType("application/json")
                .content(objectMapper.writeValueAsString(Map.of(
                    "answers", Map.of("q-1", 1, "q-2", true),
                    "flagged", List.of()
                ))))
            .andExpect(status().isBadRequest());

        // Late submission trying to sneak in q-2=true is ignored; server grades only pre-deadline draft (1/2) as TIMED_OUT.
        mockMvc.perform(post("/api/quizzes/{id}/attempts", quizId)
                .with(user(ownerId)).with(csrf())
                .contentType("application/json")
                .content(objectMapper.writeValueAsString(Map.of(
                    "attemptId", attemptId,
                    "answers", List.of(
                        Map.of("questionIndex", 0, "answer", 1),
                        Map.of("questionIndex", 1, "answer", true)
                    )
                ))))
            .andExpect(status().isCreated())
            .andExpect(jsonPath("$.status").value("TIMED_OUT"))
            .andExpect(jsonPath("$.timedOut").value(true))
            .andExpect(jsonPath("$.score").value(1))
            .andExpect(jsonPath("$.totalQuestions").value(2));

        // Review mode on the same quiz has no server deadline.
        String reviewStart = mockMvc.perform(post("/api/quizzes/{id}/attempts/start", quizId)
                .with(user(ownerId)).with(csrf())
                .contentType("application/json").content("{\"testMode\":\"review\"}"))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.testMode").value("REVIEW"))
            .andReturn().getResponse().getContentAsString();
        assertNull(objectMapper.readTree(reviewStart).get("deadline").isNull() ? null : objectMapper.readTree(reviewStart).get("deadline").asText());
        assertNotNull(objectMapper.readTree(reviewStart).get("id").asText());
        assertEquals(2, attempts.count());
    }
}
