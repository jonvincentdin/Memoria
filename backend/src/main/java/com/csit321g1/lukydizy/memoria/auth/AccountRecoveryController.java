package com.csit321g1.lukydizy.memoria.auth;

import java.util.Map;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Public endpoints for email verification and password recovery. */
@RestController
@RequestMapping("/api/auth")
public class AccountRecoveryController {

    public record EmailRequest(String email) {}
    public record VerifyRequest(String email, String code) {}
    public record ResetRequest(String token, String password) {}

    private final AccountRecoveryService recovery;

    public AccountRecoveryController(AccountRecoveryService recovery) { this.recovery = recovery; }

    /** Lets the UI show a truthful "not configured" state before the user submits a form. */
    @GetMapping("/email-status")
    public Map<String, Boolean> status() { return Map.of("configured", recovery.deliveryConfigured()); }

    @PostMapping("/forgot-password")
    public Map<String, Boolean> forgot(@RequestBody EmailRequest request) {
        recovery.requestPasswordReset(request.email());
        return Map.of("ok", true);
    }

    @PostMapping("/reset-password")
    public Map<String, Boolean> reset(@RequestBody ResetRequest request) {
        recovery.resetPassword(request.token(), request.password());
        return Map.of("ok", true);
    }

    @PostMapping("/verify-email")
    public Map<String, Boolean> verify(@RequestBody VerifyRequest request) {
        recovery.verifyEmail(request.email(), request.code());
        return Map.of("ok", true);
    }

    @PostMapping("/resend-verification")
    public Map<String, Boolean> resend(@RequestBody EmailRequest request) {
        recovery.resendVerification(request.email());
        return Map.of("ok", true);
    }
}
