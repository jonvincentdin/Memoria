package com.csit321g1.lukydizy.memoria.integrations;

import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Map;
import java.util.stream.Collectors;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/** Small JSON/form HTTP client for the provider APIs. Never includes tokens in error messages. */
@Component
public class IntegrationHttp {

    /** A provider error with its status, so callers can tell "reconnect" from "try again". */
    public static class ProviderError extends RuntimeException {
        final int status;
        ProviderError(int status, String message) { super(message); this.status = status; }
    }

    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(15)).build();
    private final ObjectMapper mapper;

    public IntegrationHttp(ObjectMapper mapper) { this.mapper = mapper; }

    public static String form(Map<String, String> values) {
        return values.entrySet().stream()
            .map(entry -> URLEncoder.encode(entry.getKey(), StandardCharsets.UTF_8) + "=" + URLEncoder.encode(entry.getValue(), StandardCharsets.UTF_8))
            .collect(Collectors.joining("&"));
    }

    public JsonNode get(String url, Map<String, String> headers) { return json(send(HttpRequest.newBuilder(URI.create(url)).GET(), headers)); }

    public String getText(String url, Map<String, String> headers) { return send(HttpRequest.newBuilder(URI.create(url)).GET(), headers); }

    public JsonNode postJson(String url, Map<String, String> headers, Object body) {
        return json(send(HttpRequest.newBuilder(URI.create(url)).header("Content-Type", "application/json")
            .POST(HttpRequest.BodyPublishers.ofString(mapper.writeValueAsString(body))), headers));
    }

    public JsonNode postForm(String url, Map<String, String> headers, Map<String, String> values) {
        return json(send(HttpRequest.newBuilder(URI.create(url)).header("Content-Type", "application/x-www-form-urlencoded")
            .POST(HttpRequest.BodyPublishers.ofString(form(values))), headers));
    }

    private JsonNode json(String body) {
        try {
            return mapper.readTree(body == null || body.isBlank() ? "{}" : body);
        } catch (RuntimeException exception) {
            throw new IntegrationException(HttpStatus.BAD_GATEWAY, "The connected service sent an unexpected response.");
        }
    }

    private String send(HttpRequest.Builder request, Map<String, String> headers) {
        headers.forEach(request::header);
        try {
            HttpResponse<String> response = http.send(request.timeout(Duration.ofSeconds(60)).build(), HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() / 100 != 2) throw new ProviderError(response.statusCode(), "Provider returned " + response.statusCode() + ".");
            return response.body();
        } catch (IOException exception) {
            throw new IntegrationException(HttpStatus.BAD_GATEWAY, "Couldn't reach the connected service. Try again in a moment.");
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new IntegrationException(HttpStatus.BAD_GATEWAY, "The request was interrupted.");
        }
    }
}
