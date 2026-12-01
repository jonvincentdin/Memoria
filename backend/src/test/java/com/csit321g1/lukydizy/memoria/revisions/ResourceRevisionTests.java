package com.csit321g1.lukydizy.memoria.revisions;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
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
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import com.csit321g1.lukydizy.memoria.users.UserEntity;
import com.csit321g1.lukydizy.memoria.users.UserRepository;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ResourceRevisionTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private UserRepository users;

    @Autowired
    private PasswordEncoder encoder;

    @Autowired
    private ResourceRevisionRepository revisions;

    private String ownerId;
    private String otherId;

    @BeforeEach
    void setUp() {
        jdbc.update("DELETE FROM resource_revisions");
        jdbc.update("DELETE FROM workbench_records");
        jdbc.update("DELETE FROM quiz_reviewers");
        jdbc.update("DELETE FROM reviewer_notes");
        jdbc.update("DELETE FROM quiz_attempts");
        jdbc.update("DELETE FROM quizzes");
        jdbc.update("DELETE FROM reviewers");
        jdbc.update("DELETE FROM notes");
        jdbc.update("DELETE FROM users");
        LocalDateTime now = LocalDateTime.now(ZoneOffset.UTC);
        ownerId = users.save(new UserEntity("Owner", "owner@example.com", encoder.encode("Secret123!"), now)).getId();
        otherId = users.save(new UserEntity("Other", "other@example.com", encoder.encode("Secret123!"), now)).getId();
    }

    @Test
    void noteUpdatesRecordSnapshotsSkipNoOpsAndRestoreSavesCurrentFirst() throws Exception {
        String noteId = createNote(ownerId, "Biology v1", "Initial cell notes");

        // Brand-new note must not fabricate revisions.
        mockMvc.perform(get("/api/revisions")
                .param("resourceType", "NOTE")
                .param("resourceId", noteId)
                .with(user(ownerId)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.revisions.length()").value(0));

        // No-op save creates no snapshot.
        updateNote(ownerId, noteId, "Biology v1", "Initial cell notes", false);
        mockMvc.perform(get("/api/revisions")
                .param("resourceType", "NOTE")
                .param("resourceId", noteId)
                .with(user(ownerId)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.revisions.length()").value(0));

        // Real edit snapshots v1.
        updateNote(ownerId, noteId, "Biology v2", "Updated mitosis notes", false);
        MvcResult listResult = mockMvc.perform(get("/api/revisions")
                .param("resourceType", "NOTE")
                .param("resourceId", noteId)
                .with(user(ownerId)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.revisions.length()").value(1))
            .andExpect(jsonPath("$.revisions[0].snapshot.title").value("Biology v1"))
            .andExpect(jsonPath("$.revisions[0].snapshot.content").value("Initial cell notes"))
            .andReturn();

        String v1RevisionId = objectMapper.readTree(listResult.getResponse().getContentAsString())
            .path("revisions").get(0).path("id").asText();

        // Restoring v1 saves v2 to history first and replaces note content with v1.
        mockMvc.perform(post("/api/revisions")
                .with(user(ownerId)).with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of("revisionId", v1RevisionId))))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.title").value("Biology v1"))
            .andExpect(jsonPath("$.content").value("Initial cell notes"));

        mockMvc.perform(get("/api/notes/" + noteId).with(user(ownerId)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.title").value("Biology v1"))
            .andExpect(jsonPath("$.content").value("Initial cell notes"));

        mockMvc.perform(get("/api/revisions")
                .param("resourceType", "NOTE")
                .param("resourceId", noteId)
                .with(user(ownerId)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.revisions.length()").value(2))
            .andExpect(jsonPath("$.revisions[0].snapshot.title").value("Biology v2"));
    }

    @Test
    void autosaveThrottlesWithinFiveMinutesWhileExplicitSaveAlwaysSnapshots() throws Exception {
        String noteId = createNote(ownerId, "Draft 1", "Line 1");

        updateNote(ownerId, noteId, "Draft 2", "Line 2", true);
        updateNote(ownerId, noteId, "Draft 3", "Line 3", true);

        // Second autosave within 5 minutes is throttled -> only Draft 1 snapshot exists.
        mockMvc.perform(get("/api/revisions")
                .param("resourceType", "NOTE")
                .param("resourceId", noteId)
                .with(user(ownerId)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.revisions.length()").value(1))
            .andExpect(jsonPath("$.revisions[0].snapshot.title").value("Draft 1"));

        // Explicit save always snapshots prior state (Draft 3).
        updateNote(ownerId, noteId, "Draft 4", "Line 4", false);
        mockMvc.perform(get("/api/revisions")
                .param("resourceType", "NOTE")
                .param("resourceId", noteId)
                .with(user(ownerId)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.revisions.length()").value(2))
            .andExpect(jsonPath("$.revisions[0].snapshot.title").value("Draft 3"));
    }

    @Test
    void reviewerRestorePreservesStyleAndLinkedNotes() throws Exception {
        String noteId = createNote(ownerId, "Source Note", "Source body");
        String reviewerId = createReviewer(ownerId, "Guide v1", "CONCISE", "Summary v1", List.of(noteId));

        mockMvc.perform(put("/api/reviewers/" + reviewerId)
                .with(user(ownerId)).with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                    "title", "Guide v2",
                    "style", "DETAILED",
                    "content", "Summary v2",
                    "noteIds", List.of(noteId)
                ))))
            .andExpect(status().isOk());

        MvcResult listResult = mockMvc.perform(get("/api/revisions")
                .param("resourceType", "REVIEWER")
                .param("resourceId", reviewerId)
                .with(user(ownerId)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.revisions.length()").value(1))
            .andReturn();

        String revId = objectMapper.readTree(listResult.getResponse().getContentAsString())
            .path("revisions").get(0).path("id").asText();

        mockMvc.perform(post("/api/revisions")
                .with(user(ownerId)).with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of("revisionId", revId))))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.title").value("Guide v1"));

        // Style (DETAILED) and linked note remain intact after restoring title/content.
        mockMvc.perform(get("/api/reviewers/" + reviewerId).with(user(ownerId)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.title").value("Guide v1"))
            .andExpect(jsonPath("$.content").value("Summary v1"))
            .andExpect(jsonPath("$.style").value("DETAILED"))
            .andExpect(jsonPath("$.notes.length()").value(1))
            .andExpect(jsonPath("$.notes[0].id").value(noteId));
    }

    @Test
    void enforcesOwnershipValidationRetentionCapAndDeleteCleanup() throws Exception {
        String noteId = createNote(ownerId, "Title 0", "Content 0");
        for (int i = 1; i <= 35; i++) {
            updateNote(ownerId, noteId, "Title " + i, "Content " + i, false);
        }

        // Capped at 30 newest snapshots.
        MvcResult listResult = mockMvc.perform(get("/api/revisions")
                .param("resourceType", "NOTE")
                .param("resourceId", noteId)
                .with(user(ownerId)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.revisions.length()").value(ResourceRevisionService.MAX_REVISIONS_PER_RESOURCE))
            .andReturn();

        String revisionId = objectMapper.readTree(listResult.getResponse().getContentAsString())
            .path("revisions").get(0).path("id").asText();

        // Other user cannot list or restore owner's revisions.
        mockMvc.perform(get("/api/revisions")
                .param("resourceType", "NOTE")
                .param("resourceId", noteId)
                .with(user(otherId)))
            .andExpect(status().isNotFound());

        mockMvc.perform(post("/api/revisions")
                .with(user(otherId)).with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of("revisionId", revisionId))))
            .andExpect(status().isNotFound());

        // Unsupported resource type returns 400.
        mockMvc.perform(get("/api/revisions")
                .param("resourceType", "QUIZ")
                .param("resourceId", noteId)
                .with(user(ownerId)))
            .andExpect(status().isBadRequest());

        // Deleting the note cleans up its revisions.
        mockMvc.perform(delete("/api/notes/" + noteId).with(user(ownerId)).with(csrf()))
            .andExpect(status().isNoContent());
        assertEquals(0, revisions.count());

        // Deleting an account cleans up its revisions too.
        String secondNote = createNote(ownerId, "Before delete", "Body");
        updateNote(ownerId, secondNote, "After edit", "Body 2", false);
        assertEquals(1, revisions.count());

        mockMvc.perform(delete("/api/account")
                .with(user(ownerId)).with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of("password", "Secret123!"))))
            .andExpect(status().isOk());
        assertEquals(0, revisions.count());
    }

    private String createNote(String userId, String title, String content) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/notes")
                .with(user(userId)).with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of("title", title, "content", content))))
            .andExpect(status().isCreated())
            .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).path("id").asText();
    }

    private void updateNote(String userId, String noteId, String title, String content, boolean autosave) throws Exception {
        var req = put("/api/notes/" + noteId)
            .with(user(userId)).with(csrf())
            .contentType(MediaType.APPLICATION_JSON)
            .content(objectMapper.writeValueAsString(Map.of("title", title, "content", content)));
        if (autosave) {
            req.header("X-Memora-Autosave", "1");
        }
        mockMvc.perform(req).andExpect(status().isOk());
    }

    private String createReviewer(String userId, String title, String style, String content, List<String> noteIds) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/reviewers")
                .with(user(userId)).with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of(
                    "title", title,
                    "style", style,
                    "content", content,
                    "noteIds", noteIds
                ))))
            .andExpect(status().isCreated())
            .andReturn();
        JsonNode json = objectMapper.readTree(res.getResponse().getContentAsString());
        return json.path("id").asText();
    }
}
