package com.csit321g1.lukydizy.memoria.notifications;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Map;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import com.csit321g1.lukydizy.memoria.users.UserEntity;
import com.csit321g1.lukydizy.memoria.users.UserRepository;

import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class NotificationTests {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private UserRepository users;
    @Autowired private NotificationService notificationService;

    private String ownerId;
    private String otherId;

    @BeforeEach
    void setUp() {
        jdbc.update("DELETE FROM notifications");
        jdbc.update("DELETE FROM notes");
        jdbc.update("DELETE FROM users");
        LocalDateTime now = LocalDateTime.now(ZoneOffset.UTC);
        ownerId = users.save(new UserEntity("Owner", "owner@example.com", "hash", now)).getId();
        otherId = users.save(new UserEntity("Other", "other@example.com", "hash", now)).getId();
    }

    @Test
    void importingNoteDeliversUnreadNotificationWithAccessibleLinkAndConsistentReadState() throws Exception {
        // Initially empty.
        mockMvc.perform(get("/api/notifications").with(user(ownerId)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.notifications.length()").value(0))
            .andExpect(jsonPath("$.unreadCount").value(0));

        // Importing a note generates a notification linking to /notes/{id}.
        MockMultipartFile file = new MockMultipartFile(
            "file",
            "lecture-1.txt",
            "text/plain",
            "Introduction to algorithms.".getBytes(StandardCharsets.UTF_8)
        );
        String noteJson = mockMvc.perform(multipart("/api/notes/import").file(file).with(user(ownerId)).with(csrf()))
            .andExpect(status().isCreated())
            .andReturn().getResponse().getContentAsString();
        String noteId = objectMapper.readTree(noteJson).get("id").asText();

        // Owner sees 1 unread notification linking to the accessible note.
        String listJson = mockMvc.perform(get("/api/notifications").with(user(ownerId)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.notifications.length()").value(1))
            .andExpect(jsonPath("$.unreadCount").value(1))
            .andExpect(jsonPath("$.notifications[0].href").value("/notes/" + noteId))
            .andExpect(jsonPath("$.notifications[0].readAt").isEmpty())
            .andReturn().getResponse().getContentAsString();
        String notificationId = objectMapper.readTree(listJson).get("notifications").get(0).get("id").asText();

        // Other user cannot see or mark owner's notification.
        mockMvc.perform(get("/api/notifications").with(user(otherId)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.notifications.length()").value(0))
            .andExpect(jsonPath("$.unreadCount").value(0));

        mockMvc.perform(patch("/api/notifications").with(user(otherId)).with(csrf())
                .contentType("application/json")
                .content(objectMapper.writeValueAsString(Map.of("id", notificationId))))
            .andExpect(status().isNotFound());

        // Owner marks the single notification read -> unreadCount becomes 0.
        mockMvc.perform(patch("/api/notifications").with(user(ownerId)).with(csrf())
                .contentType("application/json")
                .content(objectMapper.writeValueAsString(Map.of("id", notificationId))))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.unreadCount").value(0))
            .andExpect(jsonPath("$.notifications[0].readAt").exists());

        // Deliver two more and test Mark All Read.
        notificationService.notify(ownerId, "QUIZ_COMPLETED", "Quiz completed: Algebra", "Score 8/10", "/quizzes/abc/results");
        notificationService.notify(ownerId, "REVISION_RESTORED", "Revision restored: Notes", "Restored", "https://evil.example/phish");

        mockMvc.perform(get("/api/notifications").with(user(ownerId)))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.unreadCount").value(2))
            // External href is sanitized to /notifications.
            .andExpect(jsonPath("$.notifications[0].href").value("/notifications"));

        mockMvc.perform(patch("/api/notifications").with(user(ownerId)).with(csrf()))
            .andExpect(status().isOk())
            .andExpect(jsonPath("$.unreadCount").value(0));
    }
}
