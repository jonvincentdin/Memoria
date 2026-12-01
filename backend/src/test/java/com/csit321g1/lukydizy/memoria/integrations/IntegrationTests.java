package com.csit321g1.lukydizy.memoria.integrations;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.endsWith;
import static org.hamcrest.Matchers.startsWith;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CopyOnWriteArrayList;

import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.util.UriComponentsBuilder;

import com.csit321g1.lukydizy.memoria.users.UserEntity;
import com.csit321g1.lukydizy.memoria.users.UserRepository;
import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

class IntegrationTests {

    static final String DOC_ID = "doc_1234567890abc";
    static final String PAGE_ID = "0123456789abcdef0123456789abcdef";
    static final List<String> calls = new CopyOnWriteArrayList<>();
    static volatile String grantedScope = "openid email " + IntegrationService.DRIVE_SCOPE;
    static volatile String accessToken = "google-access-1";
    static final HttpServer server;

    static {
        try {
            server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        } catch (IOException exception) {
            throw new IllegalStateException(exception);
        }
        server.createContext("/", IntegrationTests::handle);
        server.start();
    }

    @AfterAll
    static void stop() { server.stop(0); }

    static void handle(HttpExchange exchange) throws IOException {
        String body = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
        String path = exchange.getRequestURI().getPath();
        String auth = String.valueOf(exchange.getRequestHeaders().getFirst("Authorization"));
        calls.add(exchange.getRequestMethod() + " " + path + " " + auth + " " + body);
        int code = 200;
        String reply;
        String type = "application/json";
        if (path.equals("/google/token") && body.contains("grant_type=authorization_code")) {
            reply = "{\"access_token\":\"google-access-1\",\"refresh_token\":\"google-refresh-1\",\"expires_in\":3600,\"scope\":\"" + grantedScope + "\"}";
        } else if (path.equals("/google/token") && body.contains("grant_type=refresh_token")) {
            reply = "{\"access_token\":\"google-access-2\",\"expires_in\":3600}";
        } else if (path.equals("/google/revoke")) {
            reply = "{}";
        } else if (!auth.equals("Bearer " + accessToken) && path.startsWith("/gapi/")) {
            code = 401;
            reply = "{\"error\":{\"message\":\"invalid token google-access-1\"}}";
        } else if (path.equals("/gapi/oauth2/v3/userinfo")) {
            reply = "{\"email\":\"mina@gmail.test\"}";
        } else if (path.equals("/gapi/drive/v3/files")) {
            reply = "{\"files\":[{\"id\":\"" + DOC_ID + "\",\"name\":\"Cell Biology\",\"webViewLink\":\"https://docs.google.com/document/d/" + DOC_ID + "\"}],\"nextPageToken\":\"page-2\"}";
        } else if (path.equals("/gapi/drive/v3/files/" + DOC_ID)) {
            reply = "{\"name\":\"Cell Biology\",\"mimeType\":\"" + IntegrationService.GOOGLE_DOC + "\"}";
        } else if (path.equals("/gapi/drive/v3/files/" + DOC_ID + "/export")) {
            type = "text/markdown";
            reply = "# Cells\n\nThe **mitochondria** makes ATP.\n";
        } else if (path.startsWith("/gapi/drive/v3/files/")) {
            code = 404;
            reply = "{}";
        } else if (path.equals("/notion/oauth/token")) {
            boolean basic = auth.startsWith("Basic ");
            code = basic ? 200 : 401;
            reply = "{\"access_token\":\"notion-secret\",\"workspace_name\":\"Study Space\"}";
        } else if (!auth.equals("Bearer notion-secret")) {
            code = 401;
            reply = "{}";
        } else if (path.equals("/notion/search")) {
            reply = "{\"results\":[{\"id\":\"" + PAGE_ID + "\",\"url\":\"https://www.notion.so/Week-1-" + PAGE_ID + "\",\"properties\":{\"Name\":{\"type\":\"title\",\"title\":[{\"plain_text\":\"Week 1\"}]}}}],\"has_more\":false}";
        } else if (path.equals("/notion/pages/" + PAGE_ID)) {
            reply = "{\"id\":\"" + PAGE_ID + "\",\"properties\":{\"title\":{\"type\":\"title\",\"title\":[{\"plain_text\":\"Week 1\"}]}}}";
        } else if (path.equals("/notion/blocks/" + PAGE_ID + "/children") && !exchange.getRequestURI().getQuery().contains("start_cursor")) {
            reply = "{\"results\":["
                + "{\"type\":\"heading_1\",\"heading_1\":{\"rich_text\":[{\"plain_text\":\"Photosynthesis\"}]}},"
                + "{\"type\":\"paragraph\",\"paragraph\":{\"rich_text\":[{\"plain_text\":\"Light \"},{\"plain_text\":\"matters\",\"annotations\":{\"bold\":true}}]}},"
                + "{\"id\":\"b-list\",\"type\":\"numbered_list_item\",\"has_children\":true,\"numbered_list_item\":{\"rich_text\":[{\"plain_text\":\"Absorb light\"}]}},"
                + "{\"type\":\"numbered_list_item\",\"numbered_list_item\":{\"rich_text\":[{\"plain_text\":\"Fix carbon\"}]}}"
                + "],\"has_more\":true,\"next_cursor\":\"c2\"}";
        } else if (path.equals("/notion/blocks/" + PAGE_ID + "/children")) {
            reply = "{\"results\":[{\"type\":\"code\",\"code\":{\"language\":\"python\",\"rich_text\":[{\"plain_text\":\"print(1)\"}]}}],\"has_more\":false}";
        } else if (path.equals("/notion/blocks/b-list/children")) {
            reply = "{\"results\":[{\"type\":\"bulleted_list_item\",\"bulleted_list_item\":{\"rich_text\":[{\"plain_text\":\"Chlorophyll\"}]}}],\"has_more\":false}";
        } else {
            code = 404;
            reply = "{\"message\":\"Could not find page\"}";
        }
        byte[] bytes = reply.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().add("Content-Type", type);
        exchange.sendResponseHeaders(code, bytes.length);
        exchange.getResponseBody().write(bytes);
        exchange.close();
    }

    @Test
    void extractsNotionPageIds() {
        assertEquals(PAGE_ID, NotionMarkdown.pageId("https://www.notion.so/team/Week-1-" + PAGE_ID + "?pvs=4"));
        assertEquals(PAGE_ID, NotionMarkdown.pageId("01234567-89ab-cdef-0123-456789abcdef"));
        assertNull(NotionMarkdown.pageId("https://example.com/not-notion"));
    }

    abstract static class Base {
        @Autowired MockMvc mockMvc;
        @Autowired JdbcTemplate jdbc;
        @Autowired UserRepository users;
        String userId;

        @BeforeEach
        void setUp() {
            jdbc.update("DELETE FROM integration_connections");
            jdbc.update("DELETE FROM notes");
            calls.clear();
            accessToken = "google-access-1";
            grantedScope = "openid email " + IntegrationService.DRIVE_SCOPE;
            userId = users.findByEmail("mina@example.com").map(UserEntity::getId).orElseGet(() ->
                users.save(new UserEntity("Mina", "mina@example.com", "x", LocalDateTime.now())).getId());
        }
    }

    @Nested
    @SpringBootTest
    @AutoConfigureMockMvc
    @ActiveProfiles("test")
    class NotConfigured extends Base {
        @Test
        void saysSoInsteadOfPretending() throws Exception {
            mockMvc.perform(get("/api/integrations").with(user(userId)))
                .andExpect(jsonPath("$.configured.google").value(false)).andExpect(jsonPath("$.configured.notion").value(false))
                .andExpect(jsonPath("$.connections.length()").value(0));
            mockMvc.perform(get("/api/integrations/google/connect").with(user(userId)))
                .andExpect(status().isFound()).andExpect(header().string("Location", containsString("integration_error=google_not_configured")));
            mockMvc.perform(get("/api/integrations/notion/resources").with(user(userId))).andExpect(status().isServiceUnavailable());
            mockMvc.perform(get("/api/integrations/dropbox/connect").with(user(userId))).andExpect(status().isNotFound());
        }
    }

    @Nested
    @SpringBootTest(properties = {
        "app.integrations.encryption-secret=test-integration-secret",
        "app.integrations.google.client-id=g-client", "app.integrations.google.client-secret=g-secret",
        "app.integrations.notion.client-id=n-client", "app.integrations.notion.client-secret=n-secret",
        "app.base-url=http://app.test"
    })
    @AutoConfigureMockMvc
    @ActiveProfiles("test")
    class Configured extends Base {

        @DynamicPropertySource
        static void urls(DynamicPropertyRegistry registry) {
            String base = "http://127.0.0.1:" + server.getAddress().getPort();
            registry.add("app.integrations.google.auth-url", () -> base + "/google/auth");
            registry.add("app.integrations.google.token-url", () -> base + "/google/token");
            registry.add("app.integrations.google.revoke-url", () -> base + "/google/revoke");
            registry.add("app.integrations.google.api-url", () -> base + "/gapi");
            registry.add("app.integrations.notion.api-url", () -> base + "/notion");
        }

        /** Runs connect → provider redirect → callback and returns the final redirect target. */
        String connect(String provider, MockHttpSession session, String stateOverride, String error) throws Exception {
            String location = mockMvc.perform(get("/api/integrations/" + provider + "/connect").with(user(userId)).session(session))
                .andExpect(status().isFound()).andReturn().getResponse().getHeader("Location");
            Map<String, List<String>> query = UriComponentsBuilder.fromUri(URI.create(location)).build().getQueryParams();
            assertEquals("http://app.test/api/integrations/" + provider + "/callback", java.net.URLDecoder.decode(query.get("redirect_uri").get(0), StandardCharsets.UTF_8));
            String state = stateOverride != null ? stateOverride : java.net.URLDecoder.decode(query.get("state").get(0), StandardCharsets.UTF_8);
            var callback = get("/api/integrations/" + provider + "/callback").with(user(userId)).session(session).param("state", state);
            if (error != null) callback.param("error", error); else callback.param("code", "auth-code");
            return mockMvc.perform(callback).andExpect(status().isFound()).andReturn().getResponse().getHeader("Location");
        }

        @Test
        void googleConnectListImportRefreshAndDisconnect() throws Exception {
            MockHttpSession session = new MockHttpSession();
            assertEquals("http://app.test/settings?connected=google#connections", connect("google", session, null, null));
            String stored = jdbc.queryForObject("SELECT access_token || refresh_token FROM integration_connections", String.class);
            assertFalse(stored.contains("google-access-1") || stored.contains("google-refresh-1"), "tokens must be encrypted");
            mockMvc.perform(get("/api/integrations").with(user(userId)))
                .andExpect(jsonPath("$.connections[0].provider").value("google"))
                .andExpect(jsonPath("$.connections[0].metadata.email").value("mina@gmail.test"));

            mockMvc.perform(get("/api/integrations/google/resources").with(user(userId)))
                .andExpect(jsonPath("$.resources[0].name").value("Cell Biology")).andExpect(jsonPath("$.nextCursor").value("page-2"));
            mockMvc.perform(post("/api/notes/import/google").with(user(userId)).with(csrf()).contentType("application/json").content("{\"fileId\":\"" + DOC_ID + "\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.note.title").value("Cell Biology"))
                .andExpect(jsonPath("$.note.content").value(startsWith("# Cells")));
            mockMvc.perform(post("/api/notes/import/google").with(user(userId)).with(csrf()).contentType("application/json").content("{\"fileId\":\"missing_doc_123\"}"))
                .andExpect(status().isNotFound()).andExpect(jsonPath("$.error").value(containsString("Choose it again")));

            // Expired access token is refreshed with the stored refresh token.
            jdbc.update("UPDATE integration_connections SET expires_at = ?", LocalDateTime.now(java.time.ZoneOffset.UTC).minusHours(2));
            accessToken = "google-access-2";
            mockMvc.perform(get("/api/integrations/google/resources").with(user(userId))).andExpect(status().isOk());
            assertTrue(calls.stream().anyMatch(call -> call.contains("grant_type=refresh_token")));
            // A revoked token asks the user to reconnect.
            accessToken = "something-else";
            mockMvc.perform(get("/api/integrations/google/resources").with(user(userId)))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.error").value(containsString("Reconnect")));

            mockMvc.perform(delete("/api/integrations/google").with(user(userId)).with(csrf())).andExpect(status().isOk());
            assertTrue(calls.stream().anyMatch(call -> call.startsWith("POST /google/revoke")));
            mockMvc.perform(get("/api/integrations").with(user(userId))).andExpect(jsonPath("$.connections.length()").value(0));
            mockMvc.perform(get("/api/integrations/google/resources").with(user(userId))).andExpect(status().isConflict());
        }

        @Test
        void googleRejectsBadStateDenialAndMissingScope() throws Exception {
            assertThatEndsWith(connect("google", new MockHttpSession(), "forged-state", null), "integration_error=google_invalid_state#connections");
            assertThatEndsWith(connect("google", new MockHttpSession(), null, "access_denied"), "integration_error=google_denied#connections");
            grantedScope = "openid email";
            assertThatEndsWith(connect("google", new MockHttpSession(), null, null), "integration_error=google_scope#connections");
            assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM integration_connections", Integer.class));
            // The state can't be replayed from another session.
            MockHttpSession first = new MockHttpSession();
            String location = mockMvc.perform(get("/api/integrations/google/connect").with(user(userId)).session(first)).andReturn().getResponse().getHeader("Location");
            String state = java.net.URLDecoder.decode(UriComponentsBuilder.fromUri(URI.create(location)).build().getQueryParams().get("state").get(0), StandardCharsets.UTF_8);
            mockMvc.perform(get("/api/integrations/google/callback").with(user(userId)).session(new MockHttpSession()).param("state", state).param("code", "c"))
                .andExpect(header().string("Location", endsWith("google_invalid_state#connections")));
        }

        private void assertThatEndsWith(String actual, String suffix) { assertTrue(actual.endsWith(suffix), actual); }

        @Test
        void notionConnectListAndImportNestedPaginatedBlocks() throws Exception {
            assertEquals("http://app.test/settings?connected=notion#connections", connect("notion", new MockHttpSession(), null, null));
            mockMvc.perform(get("/api/integrations").with(user(userId))).andExpect(jsonPath("$.connections[0].metadata.workspaceName").value("Study Space"));
            mockMvc.perform(get("/api/integrations/notion/resources").with(user(userId)))
                .andExpect(jsonPath("$.resources[0].name").value("Week 1")).andExpect(jsonPath("$.nextCursor").doesNotExist());
            String content = "# Photosynthesis\n\nLight **matters**\n\n1. Absorb light\n\n  - Chlorophyll\n2. Fix carbon\n\n```python\nprint(1)\n```";
            mockMvc.perform(post("/api/notes/import/notion").with(user(userId)).with(csrf()).contentType("application/json")
                    .content("{\"url\":\"https://www.notion.so/Week-1-" + PAGE_ID + "\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.note.title").value("Week 1"))
                .andExpect(jsonPath("$.note.content").value(content));
            mockMvc.perform(post("/api/notes/import/notion").with(user(userId)).with(csrf()).contentType("application/json")
                    .content("{\"url\":\"https://www.notion.so/Other-ffffffffffffffffffffffffffffffff\"}"))
                .andExpect(status().isNotFound()).andExpect(jsonPath("$.error").value(containsString("Connections")));
            mockMvc.perform(post("/api/notes/import/notion").with(user(userId)).with(csrf()).contentType("application/json").content("{\"url\":\"hello\"}"))
                .andExpect(status().isBadRequest());
        }
    }
}
