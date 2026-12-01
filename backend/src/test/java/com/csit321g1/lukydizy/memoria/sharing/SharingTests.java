package com.csit321g1.lukydizy.memoria.sharing;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.LocalDateTime;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpSession;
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
class SharingTests {

    @Autowired MockMvc mockMvc;
    @Autowired JdbcTemplate jdbc;
    @Autowired UserRepository users;
    @Autowired ObjectMapper mapper;

    String owner;
    String bob;
    String carol;

    @BeforeEach
    void setUp() {
        for (String table : new String[] {"resource_shares", "public_links", "book_members", "book_shares", "resource_revisions", "workbench_records",
            "quiz_reviewers", "reviewer_notes", "quiz_attempts", "quizzes", "reviewers", "notes", "users"}) {
            jdbc.update("DELETE FROM " + table);
        }
        owner = users.save(new UserEntity("Owner Ana", "ana@example.com", "x", LocalDateTime.now())).getId();
        bob = users.save(new UserEntity("Bob", "bob@example.com", "x", LocalDateTime.now())).getId();
        carol = users.save(new UserEntity("Carol", "carol@example.com", "x", LocalDateTime.now())).getId();
    }

    private ResultActions send(org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder request, String as, String json) throws Exception {
        if (as != null) request = request.with(user(as));
        return mockMvc.perform(request.with(csrf()).contentType("application/json").content(json == null ? "{}" : json));
    }

    private String note(String title, String content) throws Exception {
        String body = send(post("/api/notes"), owner, "{\"title\":\"" + title + "\",\"content\":\"" + content + "\"}")
            .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return mapper.readTree(body).get("id").asString();
    }

    private String ref(String id) { return "\"resourceType\":\"NOTE\",\"resourceId\":\"" + id + "\""; }

    @Test
    void invitationsGrantAndRevokeAccess() throws Exception {
        String id = note("Cells", "Mitochondria");
        // Only exact emails resolve, never partial names.
        mockMvc.perform(get("/api/users/search").param("q", "bo").with(user(owner))).andExpect(jsonPath("$.users.length()").value(0));
        mockMvc.perform(get("/api/users/search").param("q", "BOB@example.com").with(user(owner))).andExpect(jsonPath("$.users[0].name").value("Bob"));

        mockMvc.perform(get("/api/notes/" + id).with(user(bob))).andExpect(status().isNotFound());
        send(post("/api/share"), owner, "{" + ref(id) + ",\"granteeEmail\":\"nobody@example.com\"}").andExpect(status().isNotFound());
        send(post("/api/share"), bob, "{" + ref(id) + ",\"granteeEmail\":\"carol@example.com\"}").andExpect(status().isNotFound());

        String shareId = mapper.readTree(send(post("/api/share"), owner, "{" + ref(id) + ",\"granteeEmail\":\"bob@example.com\",\"permission\":\"EDIT\"}")
            .andExpect(jsonPath("$.share.user.email").value("bob@example.com")).andExpect(jsonPath("$.share.permission").value("EDIT"))
            .andReturn().getResponse().getContentAsString()).get("share").get("id").asString();

        mockMvc.perform(get("/api/notes/" + id).with(user(bob))).andExpect(status().isOk()).andExpect(jsonPath("$.content").value("Mitochondria"));
        send(put("/api/notes/" + id), bob, "{\"title\":\"Cells\",\"content\":\"Edited by Bob\"}").andExpect(status().isOk());
        mockMvc.perform(get("/api/notes/" + id).with(user(owner))).andExpect(jsonPath("$.content").value("Edited by Bob"));
        // Bob still can't delete, archive or re-share the owner's note, and Carol sees nothing.
        send(delete("/api/notes/" + id), bob, null).andExpect(status().isNotFound());
        mockMvc.perform(get("/api/share").param("resourceType", "NOTE").param("resourceId", id).with(user(bob))).andExpect(status().isNotFound());
        mockMvc.perform(get("/api/notes/" + id).with(user(carol))).andExpect(status().isNotFound());
        mockMvc.perform(get("/api/share/access").param("resourceType", "NOTE").param("resourceId", id).with(user(bob)))
            .andExpect(jsonPath("$.permission").value("EDIT")).andExpect(jsonPath("$.ownerName").value("Owner Ana"));
        mockMvc.perform(get("/api/share/incoming").with(user(bob))).andExpect(jsonPath("$.shares[0].title").value("Cells"));

        // Downgrade to view-only: reading works, saving doesn't.
        send(post("/api/share"), owner, "{" + ref(id) + ",\"granteeEmail\":\"bob@example.com\",\"permission\":\"VIEW\"}").andExpect(status().isOk());
        send(put("/api/notes/" + id), bob, "{\"title\":\"Cells\",\"content\":\"Again\"}").andExpect(status().isNotFound());
        mockMvc.perform(get("/api/notes/" + id).with(user(bob))).andExpect(status().isOk());

        send(delete("/api/share"), owner, "{" + ref(id) + ",\"shareId\":\"" + shareId + "\"}").andExpect(status().isOk());
        mockMvc.perform(get("/api/notes/" + id).with(user(bob))).andExpect(status().isNotFound());
        mockMvc.perform(get("/api/share/access").param("resourceType", "NOTE").param("resourceId", id).with(user(bob))).andExpect(jsonPath("$.permission").value("NONE"));
    }

    @Test
    void publicLinksShowOnlyContentAndCanBeRevoked() throws Exception {
        String id = note("Cells", "Mitochondria");
        mockMvc.perform(get("/api/share/public").param("resourceType", "NOTE").param("resourceId", id).with(user(owner))).andExpect(jsonPath("$.url").doesNotExist());
        send(post("/api/share/public"), bob, "{" + ref(id) + "}").andExpect(status().isNotFound());
        String url = mapper.readTree(send(post("/api/share/public"), owner, "{" + ref(id) + "}").andExpect(jsonPath("$.url").value(containsString("/s/")))
            .andReturn().getResponse().getContentAsString()).get("url").asString();
        String token = url.substring(url.lastIndexOf('/') + 1);

        mockMvc.perform(get("/api/public/s/" + token)).andExpect(status().isOk())
            .andExpect(jsonPath("$.title").value("Cells")).andExpect(jsonPath("$.content").value("Mitochondria"))
            .andExpect(jsonPath("$.ownerName").value("Owner Ana")).andExpect(jsonPath("$.ownerId").doesNotExist());
        mockMvc.perform(get("/api/public/s/not-a-token")).andExpect(status().isNotFound());

        send(post("/api/notes/" + id + "/archive"), owner, null).andExpect(status().isOk());
        mockMvc.perform(get("/api/public/s/" + token)).andExpect(status().isNotFound());
        send(post("/api/notes/" + id + "/restore"), owner, null).andExpect(status().isOk());
        mockMvc.perform(get("/api/public/s/" + token)).andExpect(status().isOk());

        send(delete("/api/share/public"), owner, "{" + ref(id) + "}").andExpect(status().isOk());
        mockMvc.perform(get("/api/public/s/" + token)).andExpect(status().isNotFound());
    }

    private String book(String noteId, String foreignNoteId) throws Exception {
        String json = "{\"title\":\"Biology Book\",\"slug\":\"bio-book-01\",\"kind\":\"BOOK\",\"items\":["
            + "{\"id\":\"i1\",\"resourceType\":\"NOTE\",\"resourceId\":\"" + noteId + "\"},"
            + "{\"id\":\"i2\",\"resourceType\":\"NOTE\",\"resourceId\":\"" + foreignNoteId + "\"}]}";
        JsonNode created = mapper.readTree(send(post("/api/workbench/shareCollection"), owner, json).andExpect(status().isCreated()).andReturn().getResponse().getContentAsString());
        return created.get("id").asString();
    }

    @Test
    void booksPublishWithPasswordExpiryAndMembers() throws Exception {
        String noteId = note("Cells", "Mitochondria");
        String bobsNote = mapper.readTree(send(post("/api/notes"), bob, "{\"title\":\"Private\",\"content\":\"Bob only\"}")
            .andReturn().getResponse().getContentAsString()).get("id").asString();
        String bookId = book(noteId, bobsNote);

        mockMvc.perform(get("/api/public/books/bio-book-01")).andExpect(status().isNotFound());
        send(patch("/api/share/books/" + bookId), bob, "{\"isPublished\":true}").andExpect(status().isNotFound());
        send(patch("/api/share/books/" + bookId), owner, "{\"isPublished\":true}").andExpect(jsonPath("$.isPublished").value(true));

        // Only the owner's own item appears, even though the document lists Bob's note too.
        mockMvc.perform(get("/api/public/books/bio-book-01")).andExpect(status().isOk())
            .andExpect(jsonPath("$.title").value("Biology Book"))
            .andExpect(jsonPath("$.notes.length()").value(1)).andExpect(jsonPath("$.notes[0].content").value("Mitochondria"))
            .andExpect(jsonPath("$.items.length()").value(1)).andExpect(jsonPath("$.canExport").value(true));

        send(patch("/api/share/books/" + bookId), owner, "{\"linkPermission\":\"EDIT\"}").andExpect(status().isBadRequest());
        send(patch("/api/share/books/" + bookId), owner, "{\"password\":\"abc\"}").andExpect(status().isBadRequest());
        send(patch("/api/share/books/" + bookId), owner, "{\"password\":\"open-sesame\"}").andExpect(jsonPath("$.passwordProtected").value(true));
        String stored = jdbc.queryForObject("SELECT password_hash FROM book_shares", String.class);
        org.junit.jupiter.api.Assertions.assertTrue(stored.startsWith("$2"), "password must be BCrypt-hashed");

        MockHttpSession visitor = new MockHttpSession();
        mockMvc.perform(get("/api/public/books/bio-book-01").session(visitor)).andExpect(status().isForbidden())
            .andExpect(jsonPath("$.passwordRequired").value(true)).andExpect(jsonPath("$.notes").doesNotExist());
        mockMvc.perform(post("/api/public/books/bio-book-01/unlock").session(visitor).with(csrf()).contentType("application/json").content("{\"password\":\"wrong\"}"))
            .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/public/books/bio-book-01/unlock").session(visitor).with(csrf()).contentType("application/json").content("{\"password\":\"open-sesame\"}"))
            .andExpect(status().isOk());
        mockMvc.perform(get("/api/public/books/bio-book-01").session(visitor)).andExpect(status().isOk())
            .andExpect(jsonPath("$.canExport").value(false));
        mockMvc.perform(get("/api/public/books/bio-book-01").session(new MockHttpSession())).andExpect(status().isForbidden());

        // Members read without the password, even after the link is turned off; editing members isn't offered.
        send(post("/api/share/books/" + bookId + "/members"), owner, "{\"email\":\"bob@example.com\",\"permission\":\"EDIT\"}").andExpect(status().isBadRequest());
        send(post("/api/share/books/" + bookId + "/members"), owner, "{\"email\":\"bob@example.com\",\"permission\":\"VIEW\",\"allowExport\":true}")
            .andExpect(jsonPath("$.member.user.name").value("Bob")).andExpect(jsonPath("$.member.allowExport").value(true));
        send(patch("/api/share/books/" + bookId), owner, "{\"isPublished\":false}").andExpect(status().isOk());
        mockMvc.perform(get("/api/public/books/bio-book-01")).andExpect(status().isNotFound());
        mockMvc.perform(get("/api/public/books/bio-book-01").with(user(bob))).andExpect(status().isOk()).andExpect(jsonPath("$.canExport").value(true));
        mockMvc.perform(get("/api/public/books/bio-book-01").with(user(carol))).andExpect(status().isNotFound());
        mockMvc.perform(get("/api/share/incoming").with(user(bob))).andExpect(jsonPath("$.books[0].collection.slug").value("bio-book-01"));

        // Expiry.
        send(patch("/api/share/books/" + bookId), owner, "{\"isPublished\":true,\"password\":null,\"expiresAt\":\"2000-01-01T00:00:00Z\"}").andExpect(status().isBadRequest());
        jdbc.update("UPDATE book_shares SET password_hash = NULL, published = TRUE, expires_at = ?", LocalDateTime.now().minusYears(1));
        mockMvc.perform(get("/api/public/books/bio-book-01")).andExpect(status().isNotFound());
        send(patch("/api/share/books/" + bookId), owner, "{\"expiresAt\":null}").andExpect(jsonPath("$.expiresAt").doesNotExist());
        mockMvc.perform(get("/api/public/books/bio-book-01")).andExpect(status().isOk()).andExpect(jsonPath("$.ownerName").value(startsWith("Owner")));
    }
}
