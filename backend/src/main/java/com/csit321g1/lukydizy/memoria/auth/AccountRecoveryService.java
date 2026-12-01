package com.csit321g1.lukydizy.memoria.auth;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.csit321g1.lukydizy.memoria.auth.AccountTokenEntity.Purpose;
import com.csit321g1.lukydizy.memoria.shared.error.InvalidRequestException;
import com.csit321g1.lukydizy.memoria.shared.error.ServiceUnavailableException;
import com.csit321g1.lukydizy.memoria.shared.error.TooManyRequestsException;
import com.csit321g1.lukydizy.memoria.users.UserEntity;
import com.csit321g1.lukydizy.memoria.users.UserRepository;

/** Email verification codes and password reset links. */
@Service
public class AccountRecoveryService {

    static final int CODE_MINUTES = 15;
    static final int RESET_MINUTES = 30;
    static final int MAX_CODE_ATTEMPTS = 5;
    static final int RESEND_SECONDS = 60;
    private static final String INVALID_CODE = "That code is invalid or has expired. Request a new code.";
    private static final String INVALID_LINK = "This reset link is invalid or has expired.";
    private static final String SEND_FAILED = "We couldn't send the email right now. Try again in a few minutes.";

    private final SecureRandom random = new SecureRandom();
    private final UserRepository users;
    private final AccountTokenRepository tokens;
    private final EmailDelivery email;
    private final PasswordEncoder encoder;
    private final String baseUrl;

    public AccountRecoveryService(UserRepository users, AccountTokenRepository tokens, EmailDelivery email,
        PasswordEncoder encoder, @Value("${app.base-url:http://localhost:5173}") String baseUrl) {
        this.users = users;
        this.tokens = tokens;
        this.email = email;
        this.encoder = encoder;
        this.baseUrl = baseUrl.replaceAll("/+$", "");
    }

    public boolean deliveryConfigured() { return email.configured(); }

    private void requireDelivery(String feature) {
        if (!email.configured()) {
            throw new ServiceUnavailableException(feature + " email isn't configured for this installation yet. Contact the administrator.");
        }
    }

    private Optional<UserEntity> user(String address) {
        return address == null ? Optional.empty() : users.findByEmail(address.trim().toLowerCase(Locale.ROOT));
    }

    static String sha256(String value) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException(exception);
        }
    }

    private static LocalDateTime now() { return LocalDateTime.now(ZoneOffset.UTC); }

    private static boolean recent(List<AccountTokenEntity> previous) {
        return !previous.isEmpty() && previous.get(0).getCreatedAt().isAfter(now().minusSeconds(RESEND_SECONDS));
    }

    /** Sends a fresh six-digit code; earlier codes stop working. Returns whether the email was sent. */
    @Transactional
    public boolean sendVerificationCode(UserEntity user) {
        List<AccountTokenEntity> previous = tokens.findByUserIdAndPurposeOrderByCreatedAtDesc(user.getId(), Purpose.VERIFY_EMAIL.name());
        if (recent(previous)) throw new TooManyRequestsException("Please wait a minute before requesting another code.");
        previous.forEach(AccountTokenEntity::markUsed);
        String code = String.format("%06d", random.nextInt(1_000_000));
        tokens.save(new AccountTokenEntity(user.getId(), Purpose.VERIFY_EMAIL, sha256(user.getId() + ":" + code), now().plusMinutes(CODE_MINUTES)));
        return email.send(user.getEmail(), "Your Memoria verification code",
            "Hi " + user.getName() + ",\n\nYour Memoria verification code is " + code + ".\nIt expires in " + CODE_MINUTES
                + " minutes.\n\nIf you didn't create a Memoria account, you can ignore this email.");
    }

    @Transactional
    public void resendVerification(String address) {
        requireDelivery("Verification");
        Optional<UserEntity> found = user(address);
        // Unknown or already verified addresses get the same response, so accounts can't be discovered.
        if (found.isEmpty() || !found.get().needsVerification()) return;
        if (!sendVerificationCode(found.get())) throw new ServiceUnavailableException(SEND_FAILED);
    }

    @Transactional(noRollbackFor = InvalidRequestException.class)
    public void verifyEmail(String address, String code) {
        if (code == null || !code.matches("\\d{6}")) throw new InvalidRequestException("Enter the complete six-digit code.");
        UserEntity user = user(address).orElseThrow(() -> new InvalidRequestException(INVALID_CODE));
        if (!user.needsVerification()) return;
        AccountTokenEntity token = tokens.findByUserIdAndPurposeOrderByCreatedAtDesc(user.getId(), Purpose.VERIFY_EMAIL.name()).stream()
            .findFirst().filter(AccountTokenEntity::usable).orElseThrow(() -> new InvalidRequestException(INVALID_CODE));
        token.recordAttempt();
        if (token.getAttempts() > MAX_CODE_ATTEMPTS) {
            token.markUsed();
            throw new InvalidRequestException(INVALID_CODE);
        }
        byte[] expected = token.getTokenHash().getBytes(StandardCharsets.UTF_8);
        byte[] actual = sha256(user.getId() + ":" + code).getBytes(StandardCharsets.UTF_8);
        if (!MessageDigest.isEqual(expected, actual)) {
            throw new InvalidRequestException("That code doesn't match. Check the latest email and try again.");
        }
        token.markUsed();
        user.setEmailVerifiedAt(now());
        users.save(user);
    }

    @Transactional
    public void requestPasswordReset(String address) {
        requireDelivery("Password reset");
        Optional<UserEntity> found = user(address);
        if (found.isEmpty()) return;
        UserEntity user = found.get();
        List<AccountTokenEntity> previous = tokens.findByUserIdAndPurposeOrderByCreatedAtDesc(user.getId(), Purpose.RESET_PASSWORD.name());
        // Quietly skip rapid repeats so the endpoint can't be used to flood an inbox.
        if (recent(previous)) return;
        previous.forEach(AccountTokenEntity::markUsed);
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String secret = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        tokens.save(new AccountTokenEntity(user.getId(), Purpose.RESET_PASSWORD, sha256(secret), now().plusMinutes(RESET_MINUTES)));
        boolean sent = email.send(user.getEmail(), "Reset your Memoria password",
            "Hi " + user.getName() + ",\n\nUse this link to choose a new Memoria password. It expires in " + RESET_MINUTES
                + " minutes and works once:\n\n" + baseUrl + "/reset-password?token=" + secret
                + "\n\nIf you didn't ask for this, you can ignore this email; your password stays the same.");
        if (!sent) throw new ServiceUnavailableException(SEND_FAILED);
    }

    @Transactional
    public void resetPassword(String secret, String password) {
        if (password == null || password.length() < 8 || password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new InvalidRequestException("Use a password of at least 8 characters and at most 72 bytes.");
        }
        Optional<AccountTokenEntity> match = secret == null || secret.isBlank() ? Optional.empty()
            : tokens.findByTokenHashAndPurpose(sha256(secret), Purpose.RESET_PASSWORD.name());
        AccountTokenEntity token = match.filter(AccountTokenEntity::usable).orElseThrow(() -> new InvalidRequestException(INVALID_LINK));
        UserEntity user = users.findById(token.getUserId()).orElseThrow(() -> new InvalidRequestException(INVALID_LINK));
        token.markUsed();
        user.setPasswordHash(encoder.encode(password));
        // The link arrived by email, which proves the user owns the address.
        if (user.needsVerification()) user.setEmailVerifiedAt(now());
        users.save(user);
    }
}
