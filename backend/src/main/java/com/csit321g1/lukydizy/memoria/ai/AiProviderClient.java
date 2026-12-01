package com.csit321g1.lukydizy.memoria.ai;

import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/** Calls the provider HTTP APIs directly. Keys stay on the server and are redacted from errors. */
@Component
public class AiProviderClient {

    private static final Duration TIMEOUT = Duration.ofSeconds(90);
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(15)).build();
    private final ObjectMapper mapper;
    private final String openAiUrl;
    private final String anthropicUrl;
    private final String geminiUrl;

    public AiProviderClient(ObjectMapper mapper,
        @Value("${app.ai.openai-url:https://api.openai.com/v1}") String openAiUrl,
        @Value("${app.ai.anthropic-url:https://api.anthropic.com/v1}") String anthropicUrl,
        @Value("${app.ai.gemini-url:https://generativelanguage.googleapis.com/v1beta}") String geminiUrl) {
        this.mapper = mapper;
        this.openAiUrl = trim(openAiUrl);
        this.anthropicUrl = trim(anthropicUrl);
        this.geminiUrl = trim(geminiUrl);
    }

    private static String trim(String url) { return url.replaceAll("/+$", ""); }

    /**
     * Returns the generated text. A non-blank baseUrl switches OpenAI to an
     * OpenAI-compatible chat/completions gateway (used for the shared system key).
     */
    public String generate(AiProvider provider, String apiKey, String model, String prompt, String baseUrl) {
        try {
            return switch (provider) {
                case OPENAI -> baseUrl == null || baseUrl.isBlank()
                    ? openAiResponses(apiKey, model, prompt)
                    : chatCompletions(trim(baseUrl), apiKey, model, prompt);
                case ANTHROPIC -> anthropic(apiKey, model, prompt);
                case GEMINI -> gemini(apiKey, model, prompt);
            };
        } catch (IOException exception) {
            throw new AiException(HttpStatus.BAD_GATEWAY, "Couldn't reach " + label(provider) + ". Check your connection and try again.");
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new AiException(HttpStatus.BAD_GATEWAY, "The AI request was interrupted.");
        }
    }

    static String label(AiProvider provider) {
        return switch (provider) { case OPENAI -> "OpenAI"; case ANTHROPIC -> "Anthropic"; case GEMINI -> "Google Gemini"; };
    }

    private String openAiResponses(String key, String model, String prompt) throws IOException, InterruptedException {
        JsonNode body = post(AiProvider.OPENAI, key, openAiUrl + "/responses", Map.of("Authorization", "Bearer " + key),
            Map.of("model", model, "input", prompt, "store", false));
        if (body.hasNonNull("output_text")) return body.get("output_text").asString();
        StringBuilder text = new StringBuilder();
        for (JsonNode item : body.path("output")) for (JsonNode part : item.path("content")) {
            if ("output_text".equals(part.path("type").asString(""))) text.append(part.path("text").asString(""));
        }
        return nonEmpty(text.toString());
    }

    private String chatCompletions(String baseUrl, String key, String model, String prompt) throws IOException, InterruptedException {
        JsonNode body = post(AiProvider.OPENAI, key, baseUrl + "/chat/completions", Map.of("Authorization", "Bearer " + key),
            Map.of("model", model, "messages", List.of(Map.of("role", "user", "content", prompt)), "max_tokens", 8192));
        return nonEmpty(body.path("choices").path(0).path("message").path("content").asString(""));
    }

    private String anthropic(String key, String model, String prompt) throws IOException, InterruptedException {
        JsonNode body = post(AiProvider.ANTHROPIC, key, anthropicUrl + "/messages", Map.of("x-api-key", key, "anthropic-version", "2023-06-01"),
            Map.of("model", model, "max_tokens", 8192, "messages", List.of(Map.of("role", "user", "content", prompt))));
        StringBuilder text = new StringBuilder();
        for (JsonNode part : body.path("content")) if ("text".equals(part.path("type").asString(""))) text.append(part.path("text").asString(""));
        return nonEmpty(text.toString());
    }

    private String gemini(String key, String model, String prompt) throws IOException, InterruptedException {
        String url = geminiUrl + "/models/" + URLEncoder.encode(model, StandardCharsets.UTF_8) + ":generateContent";
        JsonNode body = post(AiProvider.GEMINI, key, url, Map.of("x-goog-api-key", key),
            Map.of("contents", List.of(Map.of("role", "user", "parts", List.of(Map.of("text", prompt))))));
        StringBuilder text = new StringBuilder();
        for (JsonNode candidate : body.path("candidates")) for (JsonNode part : candidate.path("content").path("parts")) text.append(part.path("text").asString(""));
        return nonEmpty(text.toString());
    }

    private static String nonEmpty(String text) {
        if (text == null || text.isBlank()) throw new AiException(HttpStatus.BAD_GATEWAY, "The provider returned an empty response.");
        return text;
    }

    private JsonNode post(AiProvider provider, String key, String url, Map<String, String> headers, Object payload) throws IOException, InterruptedException {
        HttpRequest.Builder request = HttpRequest.newBuilder(URI.create(url)).timeout(TIMEOUT)
            .header("Content-Type", "application/json")
            .POST(HttpRequest.BodyPublishers.ofString(mapper.writeValueAsString(payload)));
        headers.forEach(request::header);
        HttpResponse<String> response = http.send(request.build(), HttpResponse.BodyHandlers.ofString());
        JsonNode body;
        try {
            body = mapper.readTree(response.body());
        } catch (RuntimeException exception) {
            body = mapper.createObjectNode();
        }
        if (response.statusCode() / 100 != 2) {
            String detail = body.path("error").path("message").asString(body.path("message").asString(""));
            String message = label(provider) + " returned " + response.statusCode() + (detail.isBlank() ? "." : ": " + detail);
            throw new AiException(HttpStatus.BAD_GATEWAY, redact(message, key));
        }
        return body;
    }

    /** Providers sometimes echo part of the key in error text; never pass it on. */
    static String redact(String message, String key) {
        String safe = key == null || key.isBlank() ? message : message.replace(key, "[redacted]");
        return safe.length() > 500 ? safe.substring(0, 500) : safe;
    }
}
