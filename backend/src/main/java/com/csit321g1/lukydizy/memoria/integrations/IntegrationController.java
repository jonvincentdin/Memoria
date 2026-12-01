package com.csit321g1.lukydizy.memoria.integrations;

import java.net.URI;
import java.util.Map;

import jakarta.servlet.http.HttpSession;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.csit321g1.lukydizy.memoria.notes.NoteDto.NoteResponse;
import com.csit321g1.lukydizy.memoria.shared.error.ApiError;
import com.csit321g1.lukydizy.memoria.shared.security.CurrentUser;

@RestController
public class IntegrationController {

    public record GoogleImport(String fileId) {}
    public record NotionImport(String url) {}

    private final IntegrationService integrations;

    public IntegrationController(IntegrationService integrations) { this.integrations = integrations; }

    @GetMapping("/api/integrations")
    public Map<String, Object> status() { return integrations.status(CurrentUser.id()); }

    /** Browser navigation: redirects to the provider's consent screen (or back to Settings with a reason). */
    @GetMapping("/api/integrations/{provider}/connect")
    public ResponseEntity<Void> connect(@PathVariable String provider, HttpSession session) {
        return ResponseEntity.status(HttpStatus.FOUND).location(URI.create(integrations.authorizationUrl(provider, session))).build();
    }

    @GetMapping("/api/integrations/{provider}/callback")
    public ResponseEntity<Void> callback(@PathVariable String provider, @RequestParam(required = false) String code,
        @RequestParam(required = false) String state, @RequestParam(required = false) String error, HttpSession session) {
        String target = integrations.complete(CurrentUser.id(), provider, code, state, error, session);
        return ResponseEntity.status(HttpStatus.FOUND).location(URI.create(target)).build();
    }

    @DeleteMapping("/api/integrations/{provider}")
    public Map<String, Boolean> disconnect(@PathVariable String provider) {
        integrations.disconnect(CurrentUser.id(), provider);
        return Map.of("ok", true);
    }

    @GetMapping("/api/integrations/{provider}/resources")
    public Map<String, Object> resources(@PathVariable String provider, @RequestParam(required = false) String cursor) {
        return integrations.resources(CurrentUser.id(), provider, cursor);
    }

    @PostMapping("/api/integrations/google/picker")
    public Map<String, String> picker() { return integrations.picker(CurrentUser.id()); }

    @PostMapping("/api/notes/import/google")
    public ResponseEntity<Map<String, NoteResponse>> importGoogle(@RequestBody GoogleImport request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("note", integrations.importGoogle(CurrentUser.id(), request.fileId())));
    }

    @PostMapping("/api/notes/import/notion")
    public ResponseEntity<Map<String, NoteResponse>> importNotion(@RequestBody NotionImport request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("note", integrations.importNotion(CurrentUser.id(), request.url())));
    }

    @ExceptionHandler(IntegrationException.class)
    public ResponseEntity<ApiError> handle(IntegrationException exception) {
        return ResponseEntity.status(exception.status()).body(new ApiError(exception.getMessage()));
    }
}
