package com.csit321g1.lukydizy.memoria.ai;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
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
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpServer;

class AiConnectionTests {

    /** Fake provider APIs. Requests are recorded; a key containing "bad" gets a 401 that echoes the key. */
    static final List<Map<String, String>> calls = new CopyOnWriteArrayList<>();
    static final HttpServer server;

    static {
        try {
            server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        } catch (IOException exception) {
            throw new IllegalStateException(exception);
        }
        server.createContext("/", AiConnectionTests::handle);
        server.start();
    }

    static void handle(HttpExchange exchange) throws IOException {
        String body = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
        String path = exchange.getRequestURI().getPath();
        String auth = String.valueOf(exchange.getRequestHeaders().getFirst("Authorization"));
        String anthropicKey = String.valueOf(exchange.getRequestHeaders().getFirst("x-api-key"));
        String geminiKey = String.valueOf(exchange.getRequestHeaders().getFirst("x-goog-api-key"));
        calls.add(Map.of("path", path, "body", body, "auth", auth, "anthropic", anthropicKey, "gemini", geminiKey));
        String key = auth + anthropicKey + geminiKey;
        int code = 200;
        String reply;
        if (key.contains("bad")) {
            code = 401;
            reply = "{\"error\":{\"message\":\"Incorrect API key provided: " + key.replace("Bearer ", "").replace("null", "") + "\"}}";
        } else if (path.endsWith("/openai/responses")) {
            reply = "{\"output\":[{\"content\":[{\"type\":\"output_text\",\"text\":\"from openai\"}]}]}";
        } else if (path.endsWith("/chat/completions")) {
            reply = "{\"choices\":[{\"message\":{\"content\":\"from gateway\"}}]}";
        } else if (path.endsWith("/anthropic/messages")) {
            reply = "{\"content\":[{\"type\":\"text\",\"text\":\"from claude\"}]}";
        } else if (path.contains(":generateContent")) {
            reply = "{\"candidates\":[{\"content\":{\"parts\":[{\"text\":\"from gemini\"}]}}]}";
        } else {
            code = 404;
            reply = "{}";
        }
        byte[] bytes = reply.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().add("Content-Type", "application/json");
        exchange.sendResponseHeaders(code, bytes.length);
        exchange.getResponseBody().write(bytes);
        exchange.close();
    }

    @AfterAll
    static void stop() { server.stop(0); }

    static void providerUrls(DynamicPropertyRegistry registry) {
        String base = "http://127.0.0.1:" + server.getAddress().getPort();
        registry.add("app.ai.openai-url", () -> base + "/openai");
        registry.add("app.ai.anthropic-url", () -> base + "/anthropic");
        registry.add("app.ai.gemini-url", () -> base + "/gemini");
    }

    abstract static class Base {
        @Autowired MockMvc mockMvc;
        @Autowired JdbcTemplate jdbc;

        @BeforeEach
        void clear() {
            jdbc.update("DELETE FROM ai_connections");
            calls.clear();
        }

        ResultActions addKey(String userId, String json) throws Exception {
            return mockMvc.perform(post("/api/ai/connections").with(user(userId)).with(csrf()).contentType("application/json").content(json));
        }

        ResultActions generate(String userId, String source) throws Exception {
            return mockMvc.perform(post("/api/ai/general").with(user(userId)).with(csrf()).contentType("application/json")
                .content("{\"prompt\":\"Summarize photosynthesis\",\"source\":\"" + source + "\"}"));
        }
    }

    @Nested
    @SpringBootTest
    @AutoConfigureMockMvc
    @ActiveProfiles("test")
    class NotConfigured extends Base {

        @Test
        void reportsBothSourcesUnavailable() throws Exception {
            mockMvc.perform(get("/api/ai/status").with(user("u1")))
                .andExpect(jsonPath("$.systemAvailable").value(false))
                .andExpect(jsonPath("$.personalAvailable").value(false))
                .andExpect(jsonPath("$.defaults.ANTHROPIC").value("claude-haiku-4-5"));
            addKey("u1", "{\"provider\":\"OPENAI\",\"apiKey\":\"sk-test-123456\"}")
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.error").value(containsString("isn't configured")));
            generate("u1", "system").andExpect(status().isServiceUnavailable());
            generate("u1", "personal").andExpect(status().isBadRequest()).andExpect(jsonPath("$.error").value(containsString("Add an API key")));
            mockMvc.perform(get("/api/ai/status")).andExpect(status().isUnauthorized());
        }
    }

    @Nested
    @SpringBootTest(properties = "app.ai.encryption-secret=test-secret-for-ai-keys")
    @AutoConfigureMockMvc
    @ActiveProfiles("test")
    class PersonalKeys extends Base {

        @DynamicPropertySource
        static void urls(DynamicPropertyRegistry registry) { providerUrls(registry); }

        @Test
        void storesKeysEncryptedAndNeverReturnsThem() throws Exception {
            addKey("u1", "{\"provider\":\"ANTHROPIC\",\"apiKey\":\"sk-ant-secret-9876\",\"label\":\"Work\"}")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.connection.keyHint").value("9876"))
                .andExpect(content().string(not(containsString("sk-ant-secret"))));
            String stored = jdbc.queryForObject("SELECT encrypted_key FROM ai_connections", String.class);
            assertFalse(stored.contains("sk-ant-secret"));
            mockMvc.perform(get("/api/ai/connections").with(user("u1")))
                .andExpect(jsonPath("$.connections[0].provider").value("ANTHROPIC"))
                .andExpect(jsonPath("$.connections[0].label").value("Work"))
                .andExpect(content().string(not(containsString("sk-ant-secret"))));
            // Other users see nothing and can't delete it.
            mockMvc.perform(get("/api/ai/connections").with(user("u2"))).andExpect(jsonPath("$.connections.length()").value(0));
            String id = jdbc.queryForObject("SELECT id FROM ai_connections", String.class);
            mockMvc.perform(delete("/api/ai/connections").param("id", id).with(user("u2")).with(csrf())).andExpect(status().isNotFound());
            mockMvc.perform(delete("/api/ai/connections").param("id", id).with(user("u1")).with(csrf())).andExpect(status().isOk());
            assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM ai_connections", Integer.class));
        }

        @Test
        void validatesInput() throws Exception {
            addKey("u1", "{\"provider\":\"MISTRAL\",\"apiKey\":\"sk-test-123456\"}").andExpect(status().isBadRequest());
            addKey("u1", "{\"provider\":\"OPENAI\",\"apiKey\":\"short\"}").andExpect(status().isBadRequest());
            addKey("u1", "{\"provider\":\"OPENAI\",\"apiKey\":\"sk test with spaces\"}").andExpect(status().isBadRequest());
            for (int i = 0; i < AiService.MAX_CONNECTIONS; i++) addKey("u1", "{\"provider\":\"OPENAI\",\"apiKey\":\"sk-test-00000" + i + "\"}").andExpect(status().isCreated());
            addKey("u1", "{\"provider\":\"OPENAI\",\"apiKey\":\"sk-test-999999\"}").andExpect(status().isBadRequest());
        }

        @Test
        void generatesWithEachProviderAndFallsBackPastFailingKeys() throws Exception {
            addKey("u1", "{\"provider\":\"GEMINI\",\"apiKey\":\"gm-good-key-1\"}").andExpect(status().isCreated());
            generate("u1", "personal").andExpect(status().isOk()).andExpect(jsonPath("$.text").value("from gemini"))
                .andExpect(jsonPath("$.model").value("gemini-3.7-flash"));
            assertEquals("gm-good-key-1", calls.get(0).get("gemini"));

            Thread.sleep(5);
            addKey("u1", "{\"provider\":\"OPENAI\",\"apiKey\":\"sk-good-key-2\",\"model\":\"gpt-test\"}").andExpect(status().isCreated());
            calls.clear();
            generate("u1", "personal").andExpect(status().isOk()).andExpect(jsonPath("$.text").value("from openai")).andExpect(jsonPath("$.provider").value("OPENAI"));
            assertEquals("Bearer sk-good-key-2", calls.get(0).get("auth"));

            // Newest key fails; the older Gemini key is tried next.
            Thread.sleep(5);
            addKey("u1", "{\"provider\":\"ANTHROPIC\",\"apiKey\":\"sk-bad-key-3\"}").andExpect(status().isCreated());
            calls.clear();
            generate("u1", "personal").andExpect(status().isOk()).andExpect(jsonPath("$.text").value("from openai"));
            assertEquals("sk-bad-key-3", calls.get(0).get("anthropic"));
        }

        @Test
        void failedGenerationRedactsTheKey() throws Exception {
            addKey("u1", "{\"provider\":\"OPENAI\",\"apiKey\":\"sk-bad-only-key\"}").andExpect(status().isCreated());
            generate("u1", "personal").andExpect(status().isBadGateway())
                .andExpect(jsonPath("$.error").value(containsString("OpenAI returned 401")))
                .andExpect(content().string(not(containsString("sk-bad-only-key"))));
        }
    }

    @Nested
    @SpringBootTest(properties = {
        "app.ai.system.provider=OPENAI", "app.ai.system.api-key=sys-good-key", "app.ai.system.model=gateway-model"
    })
    @AutoConfigureMockMvc
    @ActiveProfiles("test")
    class SystemKey extends Base {

        @DynamicPropertySource
        static void urls(DynamicPropertyRegistry registry) {
            providerUrls(registry);
            registry.add("app.ai.system.base-url", () -> "http://127.0.0.1:" + server.getAddress().getPort() + "/gateway/v1");
        }

        @Test
        void usesTheSharedGateway() throws Exception {
            mockMvc.perform(get("/api/ai/status").with(user("u1"))).andExpect(jsonPath("$.systemAvailable").value(true));
            generate("u1", "system").andExpect(status().isOk()).andExpect(jsonPath("$.text").value("from gateway")).andExpect(jsonPath("$.source").value("system"));
            assertEquals("/gateway/v1/chat/completions", calls.get(0).get("path"));
            assertEquals("Bearer sys-good-key", calls.get(0).get("auth"));
        }
    }
}
