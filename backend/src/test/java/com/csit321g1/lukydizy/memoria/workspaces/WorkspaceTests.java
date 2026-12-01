package com.csit321g1.lukydizy.memoria.workspaces;

import static org.hamcrest.Matchers.containsString;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.time.LocalDateTime;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import com.csit321g1.lukydizy.memoria.users.UserEntity;
import com.csit321g1.lukydizy.memoria.users.UserRepository;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class WorkspaceTests {

    @Autowired MockMvc mockMvc;
    @Autowired JdbcTemplate jdbc;
    @Autowired UserRepository users;
    @Autowired ObjectMapper mapper;
    String owner;
    String editor;
    String viewer;

    @BeforeEach
    void setUp() {
        jdbc.update("DELETE FROM workspace_notes");
        jdbc.update("DELETE FROM workspace_members");
        jdbc.update("DELETE FROM workspaces");
        jdbc.update("DELETE FROM users");
        owner = users.save(new UserEntity("Owner", "owner@example.com", "x", LocalDateTime.now())).getId();
        editor = users.save(new UserEntity("Eddie", "eddie@example.com", "x", LocalDateTime.now())).getId();
        viewer = users.save(new UserEntity("Vera", "vera@example.com", "x", LocalDateTime.now())).getId();
    }

    private ResultActions act(String as, String id, String json) throws Exception {
        return mockMvc.perform(patch("/api/workspaces/" + id).with(user(as)).with(csrf()).contentType("application/json").content(json));
    }

    private JsonNode read(String as, String id) throws Exception {
        return mapper.readTree(mockMvc.perform(get("/api/workspaces/" + id).with(user(as))).andExpect(status().isOk()).andReturn().getResponse().getContentAsString());
    }

    private String create(String as, String title) throws Exception {
        return mapper.readTree(mockMvc.perform(post("/api/workspaces").with(user(as)).with(csrf()).contentType("application/json").content("{\"title\":\"" + title + "\"}"))
            .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString()).get("id").asString();
    }

    @Test
    void membersEditWithVersionChecksAndOwnerOnlyAccessControl() throws Exception {
        String id = create(owner, "Study group");
        JsonNode data = read(owner, id);
        String noteId = data.get("notes").get(0).get("id").asString();
        long version = data.get("version").asLong();

        mockMvc.perform(get("/api/workspaces/" + id).with(user(editor))).andExpect(status().isNotFound());
        act(owner, id, "{\"action\":\"invite\",\"email\":\"nobody@example.com\",\"permission\":\"EDIT\"}").andExpect(status().isNotFound());
        act(owner, id, "{\"action\":\"invite\",\"email\":\"Eddie@Example.com\",\"permission\":\"EDIT\"}").andExpect(status().isOk());
        act(owner, id, "{\"action\":\"invite\",\"email\":\"vera@example.com\",\"permission\":\"VIEW\"}").andExpect(status().isOk());
        mockMvc.perform(get("/api/workspaces").with(user(editor))).andExpect(jsonPath("$.workspaces[0].title").value("Study group"))
            .andExpect(jsonPath("$.workspaces[0]._count.members").value(2));

        // Editors save notes; the version must match or they get the newer copy back.
        act(editor, id, "{\"action\":\"save-note\",\"noteId\":\"" + noteId + "\",\"title\":\"Agenda\",\"content\":\"Eddie's notes\",\"version\":1}")
            .andExpect(status().isOk()).andExpect(jsonPath("$.version").value(2));
        act(owner, id, "{\"action\":\"save-note\",\"noteId\":\"" + noteId + "\",\"title\":\"Agenda\",\"content\":\"stale\",\"version\":1}")
            .andExpect(status().isConflict()).andExpect(jsonPath("$.currentNote.content").value("Eddie's notes"));

        // Viewers read only; editors can't change access or rename.
        act(viewer, id, "{\"action\":\"add-note\",\"title\":\"Hi\"}").andExpect(status().isForbidden());
        act(editor, id, "{\"action\":\"rename\",\"title\":\"Mine now\"}").andExpect(status().isForbidden());
        act(editor, id, "{\"action\":\"invite\",\"email\":\"vera@example.com\",\"permission\":\"EDIT\"}").andExpect(status().isForbidden());
        org.junit.jupiter.api.Assertions.assertEquals("VIEW", read(viewer, id).get("permission").asString());

        // Polling with the current version is answered with 304.
        long current = read(owner, id).get("version").asLong();
        org.junit.jupiter.api.Assertions.assertTrue(current > version);
        mockMvc.perform(get("/api/workspaces/" + id).with(user(owner)).header("If-None-Match", "\"" + current + "\"")).andExpect(status().isNotModified());
        mockMvc.perform(get("/api/workspaces/" + id).with(user(owner))).andExpect(header().string("ETag", "\"" + current + "\""));

        act(owner, id, "{\"action\":\"revoke\",\"userId\":\"" + editor + "\"}").andExpect(status().isOk());
        mockMvc.perform(get("/api/workspaces/" + id).with(user(editor))).andExpect(status().isNotFound());
        act(editor, id, "{\"action\":\"add-note\",\"title\":\"Sneaky\"}").andExpect(status().isNotFound());

        mockMvc.perform(delete("/api/workspaces/" + id).with(user(viewer)).with(csrf())).andExpect(status().isForbidden());
        mockMvc.perform(delete("/api/workspaces/" + id).with(user(owner)).with(csrf())).andExpect(status().isOk());
        mockMvc.perform(get("/api/workspaces/" + id).with(user(owner))).andExpect(status().isNotFound());
    }

    @Test
    void enforcesLimitsAndExpiry() throws Exception {
        for (int i = 0; i < WorkspaceService.MAX_OWNED; i++) create(owner, "W" + i);
        mockMvc.perform(post("/api/workspaces").with(user(owner)).with(csrf()).contentType("application/json").content("{\"title\":\"One more\"}"))
            .andExpect(status().isConflict()).andExpect(jsonPath("$.error").value(containsString("five")));
        mockMvc.perform(post("/api/workspaces").with(user(editor)).with(csrf()).contentType("application/json").content("{\"title\":\"   \"}"))
            .andExpect(status().isBadRequest());

        String id = create(editor, "Notes limit");
        for (int i = 1; i < WorkspaceService.MAX_NOTES; i++) act(editor, id, "{\"action\":\"add-note\",\"title\":\"N" + i + "\"}").andExpect(status().isOk());
        act(editor, id, "{\"action\":\"add-note\",\"title\":\"Too many\"}").andExpect(status().isConflict());

        jdbc.update("UPDATE workspaces SET expires_at = ? WHERE id = ?", java.sql.Timestamp.from(Instant.now().minusSeconds(5)), id);
        mockMvc.perform(get("/api/workspaces/" + id).with(user(editor))).andExpect(status().isGone());
        act(editor, id, "{\"action\":\"add-note\",\"title\":\"Late\"}").andExpect(status().isGone());
        mockMvc.perform(get("/api/workspaces").with(user(editor))).andExpect(jsonPath("$.workspaces.length()").value(0));
    }
}
