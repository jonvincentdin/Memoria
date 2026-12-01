package com.csit321g1.lukydizy.memoria.ai;

import java.util.List;
import java.util.Map;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.csit321g1.lukydizy.memoria.shared.error.ApiError;
import com.csit321g1.lukydizy.memoria.shared.security.CurrentUser;

@RestController
@RequestMapping("/api/ai")
public class AiController {

    public record ConnectionRequest(String provider, String apiKey, String model, String label) {}
    public record GenerateRequest(String prompt, String source) {}

    private final AiService ai;

    public AiController(AiService ai) { this.ai = ai; }

    /** Which sources are usable, so the UI never offers one that can't work. */
    @GetMapping("/status")
    public Map<String, Object> status() { return ai.status(); }

    @GetMapping("/connections")
    public Map<String, List<AiService.ConnectionView>> list() { return Map.of("connections", ai.list(CurrentUser.id())); }

    @PostMapping("/connections")
    public ResponseEntity<Map<String, AiService.ConnectionView>> add(@RequestBody ConnectionRequest request) {
        return ResponseEntity.status(201).body(Map.of("connection",
            ai.add(CurrentUser.id(), request.provider(), request.apiKey(), request.model(), request.label())));
    }

    @DeleteMapping("/connections")
    public Map<String, Boolean> remove(@RequestParam String id) {
        ai.remove(CurrentUser.id(), id);
        return Map.of("ok", true);
    }

    @PostMapping("/general")
    public AiService.Generated generate(@RequestBody GenerateRequest request) {
        return ai.generate(CurrentUser.id(), request.source(), request.prompt());
    }

    @ExceptionHandler(AiException.class)
    public ResponseEntity<ApiError> handle(AiException exception) {
        return ResponseEntity.status(exception.status()).body(new ApiError(exception.getMessage()));
    }
}
