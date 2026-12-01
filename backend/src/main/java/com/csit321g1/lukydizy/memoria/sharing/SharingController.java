package com.csit321g1.lukydizy.memoria.sharing;

import java.util.List;
import java.util.Locale;
import java.util.Map;

import jakarta.servlet.http.HttpSession;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.csit321g1.lukydizy.memoria.shared.error.ApiError;
import com.csit321g1.lukydizy.memoria.shared.security.CurrentUser;
import com.csit321g1.lukydizy.memoria.users.UserRepository;

@RestController
public class SharingController {

    public record ResourceRef(String resourceType, String resourceId, String granteeEmail, String permission, String shareId) {}
    public record MemberRequest(String email, String memberId, String permission, Boolean allowExport) {}
    public record UnlockRequest(String password) {}

    private final SharingService sharing;
    private final UserRepository users;

    public SharingController(SharingService sharing, UserRepository users) {
        this.sharing = sharing;
        this.users = users;
    }

    @GetMapping("/api/share")
    public Map<String, Object> shares(@RequestParam String resourceType, @RequestParam String resourceId) {
        return Map.of("shares", sharing.listShares(CurrentUser.id(), resourceType, resourceId));
    }

    @PostMapping("/api/share")
    public Map<String, Object> grant(@RequestBody ResourceRef request) {
        return Map.of("share", sharing.grant(CurrentUser.id(), request.resourceType(), request.resourceId(), request.granteeEmail(), request.permission()));
    }

    @DeleteMapping("/api/share")
    public Map<String, Boolean> revoke(@RequestBody ResourceRef request) {
        sharing.revoke(CurrentUser.id(), request.resourceType(), request.resourceId(), request.shareId());
        return Map.of("ok", true);
    }

    @GetMapping("/api/share/public")
    public Map<String, Object> publicLink(@RequestParam String resourceType, @RequestParam String resourceId) {
        return sharing.publicLink(CurrentUser.id(), resourceType, resourceId);
    }

    @PostMapping("/api/share/public")
    public Map<String, Object> createPublicLink(@RequestBody ResourceRef request) {
        return sharing.createPublicLink(CurrentUser.id(), request.resourceType(), request.resourceId());
    }

    @DeleteMapping("/api/share/public")
    public Map<String, Boolean> deletePublicLink(@RequestBody ResourceRef request) {
        sharing.deletePublicLink(CurrentUser.id(), request.resourceType(), request.resourceId());
        return Map.of("ok", true);
    }

    @GetMapping("/api/share/access")
    public Map<String, Object> access(@RequestParam String resourceType, @RequestParam String resourceId) {
        return sharing.access(CurrentUser.id(), resourceType, resourceId);
    }

    @GetMapping("/api/share/incoming")
    public Map<String, Object> incoming() { return sharing.incoming(CurrentUser.id()); }

    /** Exact-email lookup only, so the user directory can't be browsed by name. */
    @GetMapping("/api/users/search")
    public Map<String, Object> searchUsers(@RequestParam(defaultValue = "") String q) {
        String email = q.trim().toLowerCase(Locale.ROOT);
        if (!email.matches("[^@\\s]+@[^@\\s]+\\.[^@\\s]+")) return Map.of("users", List.of());
        return Map.of("users", users.findByEmail(email).filter(user -> !user.getId().equals(CurrentUser.id()))
            .map(user -> List.of(Map.of("id", user.getId(), "name", user.getName(), "email", user.getEmail()))).orElse(List.of()));
    }

    @GetMapping("/api/share/books/{bookId}")
    public Map<String, Object> book(@PathVariable String bookId) { return sharing.bookSharing(CurrentUser.id(), bookId); }

    @PatchMapping("/api/share/books/{bookId}")
    public Map<String, Object> updateBook(@PathVariable String bookId, @RequestBody Map<String, Object> changes) {
        return sharing.updateBook(CurrentUser.id(), bookId, changes);
    }

    @DeleteMapping("/api/share/books/{bookId}")
    public Map<String, Boolean> deleteBook(@PathVariable String bookId) {
        sharing.deleteBook(CurrentUser.id(), bookId);
        return Map.of("ok", true);
    }

    @PostMapping("/api/share/books/{bookId}/members")
    public Map<String, Object> addMember(@PathVariable String bookId, @RequestBody MemberRequest request) {
        return Map.of("member", sharing.addMember(CurrentUser.id(), bookId, request.email(), request.permission(), request.allowExport()));
    }

    @PatchMapping("/api/share/books/{bookId}/members")
    public Map<String, Object> updateMember(@PathVariable String bookId, @RequestBody MemberRequest request) {
        return Map.of("member", sharing.updateMember(CurrentUser.id(), bookId, request.memberId(), request.permission(), request.allowExport()));
    }

    @DeleteMapping("/api/share/books/{bookId}/members")
    public Map<String, Boolean> removeMember(@PathVariable String bookId, @RequestParam String memberId) {
        sharing.removeMember(CurrentUser.id(), bookId, memberId);
        return Map.of("ok", true);
    }

    // Public endpoints (no sign-in required; see SecurityConfig).

    @GetMapping("/api/public/s/{token}")
    public Map<String, Object> publicResource(@PathVariable String token) { return sharing.publicResource(token); }

    @GetMapping("/api/public/books/{slug}")
    public ResponseEntity<Map<String, Object>> publicBook(@PathVariable String slug, HttpSession session) {
        Map<String, Object> book = sharing.publicBook(slug, viewerId(), session);
        return ResponseEntity.status(Boolean.TRUE.equals(book.get("passwordRequired")) ? HttpStatus.FORBIDDEN : HttpStatus.OK).body(book);
    }

    @PostMapping("/api/public/books/{slug}/unlock")
    public Map<String, Boolean> unlock(@PathVariable String slug, @RequestBody UnlockRequest request, HttpSession session) {
        sharing.unlock(slug, request.password(), session);
        return Map.of("ok", true);
    }

    private static String viewerId() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        return authentication == null || !authentication.isAuthenticated() || authentication instanceof AnonymousAuthenticationToken ? null : authentication.getName();
    }

    @ExceptionHandler(SharingException.class)
    public ResponseEntity<ApiError> handle(SharingException exception) {
        return ResponseEntity.status(exception.status()).body(new ApiError(exception.getMessage()));
    }
}
