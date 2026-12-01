package com.csit321g1.lukydizy.memoria.auth;

import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.clearInvocations;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.regex.Matcher;
import java.util.regex.Pattern;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mail.MailSendException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;

import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

class AccountRecoveryTests {

    abstract static class Base {
        @Autowired MockMvc mockMvc;
        @Autowired ObjectMapper objectMapper;
        @Autowired JdbcTemplate jdbc;
        @Autowired AccountTokenRepository tokens;

        @BeforeEach
        void clear() {
            jdbc.update("DELETE FROM account_tokens");
            jdbc.update("DELETE FROM users");
        }

        ResultActions postJson(String path, String body) throws Exception {
            MvcResult csrf = mockMvc.perform(get("/api/auth/csrf")).andReturn();
            JsonNode token = objectMapper.readTree(csrf.getResponse().getContentAsString());
            MockHttpSession session = (MockHttpSession) csrf.getRequest().getSession(false);
            return mockMvc.perform(post(path).session(session)
                .header(token.get("headerName").asText(), token.get("token").asText())
                .contentType("application/json").content(body));
        }

        ResultActions register(String email) throws Exception {
            return postJson("/api/auth/register", "{\"name\":\"Mina\",\"email\":\"" + email + "\",\"password\":\"correct-horse\"}");
        }
    }

    /** Default installation: no SMTP host, so email features must say so instead of pretending. */
    @Nested
    @SpringBootTest
    @AutoConfigureMockMvc
    @ActiveProfiles("test")
    class WithoutEmailDelivery extends Base {

        @Test
        void reportsUnavailableAndKeepsDirectRegistration() throws Exception {
            mockMvc.perform(get("/api/auth/email-status")).andExpect(status().isOk()).andExpect(jsonPath("$.configured").value(false));
            postJson("/api/auth/forgot-password", "{\"email\":\"mina@example.com\"}")
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.error").value(org.hamcrest.Matchers.containsString("isn't configured")));
            postJson("/api/auth/resend-verification", "{\"email\":\"mina@example.com\"}").andExpect(status().isServiceUnavailable());
            // Registration still signs the user in directly; no verification is promised.
            register("mina@example.com").andExpect(status().isCreated()).andExpect(jsonPath("$.userId").exists());
            postJson("/api/auth/login", "{\"email\":\"mina@example.com\",\"password\":\"correct-horse\"}").andExpect(status().isOk());
        }

        @Test
        void rejectsUnknownResetTokens() throws Exception {
            postJson("/api/auth/reset-password", "{\"token\":\"not-a-real-token\",\"password\":\"new-password-1\"}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("This reset link is invalid or has expired."));
            postJson("/api/auth/reset-password", "{\"token\":\"x\",\"password\":\"short\"}").andExpect(status().isBadRequest());
        }
    }

    /** SMTP configured: codes and links are emailed, and only hashes are stored. */
    @Nested
    @SpringBootTest(properties = "app.mail.from=Memoria <no-reply@memoria.test>")
    @AutoConfigureMockMvc
    @ActiveProfiles("test")
    class WithEmailDelivery extends Base {

        @MockitoBean JavaMailSender mail;

        @BeforeEach
        void resetMail() { reset(mail); }

        private String lastEmail() {
            ArgumentCaptor<SimpleMailMessage> captor = ArgumentCaptor.forClass(SimpleMailMessage.class);
            verify(mail, atLeastOnce()).send(captor.capture());
            return captor.getValue().getText();
        }

        private static String find(String regex, String text) {
            Matcher matcher = Pattern.compile(regex).matcher(text);
            assertTrue(matcher.find(), "pattern not found in email");
            return matcher.group(1);
        }

        @Test
        void registrationRequiresVerificationBeforeSignIn() throws Exception {
            mockMvc.perform(get("/api/auth/email-status")).andExpect(jsonPath("$.configured").value(true));
            register("Mina@Example.com").andExpect(status().isCreated())
                .andExpect(jsonPath("$.requiresVerification").value(true))
                .andExpect(jsonPath("$.email").value("mina@example.com"))
                .andExpect(jsonPath("$.userId").doesNotExist());
            String code = find("code is (\\d{6})", lastEmail());

            postJson("/api/auth/login", "{\"email\":\"mina@example.com\",\"password\":\"correct-horse\"}")
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error").value(org.hamcrest.Matchers.startsWith("Verify your email")));
            // A wrong password still gets the generic message, so the 403 can't be used to probe accounts.
            postJson("/api/auth/login", "{\"email\":\"mina@example.com\",\"password\":\"wrong-password\"}").andExpect(status().isUnauthorized());

            String wrong = code.equals("000000") ? "111111" : "000000";
            postJson("/api/auth/verify-email", "{\"email\":\"mina@example.com\",\"code\":\"" + wrong + "\"}").andExpect(status().isBadRequest());
            postJson("/api/auth/verify-email", "{\"email\":\"mina@example.com\",\"code\":\"" + code + "\"}").andExpect(status().isOk());
            postJson("/api/auth/login", "{\"email\":\"mina@example.com\",\"password\":\"correct-horse\"}").andExpect(status().isOk());
            assertTrue(tokens.findAll().stream().noneMatch(token -> token.getTokenHash().contains(code)));
        }

        @Test
        void codesLockAfterTooManyAttemptsAndResendIsThrottled() throws Exception {
            register("mina@example.com").andExpect(status().isCreated());
            String code = find("code is (\\d{6})", lastEmail());
            String wrong = code.equals("000000") ? "111111" : "000000";
            for (int i = 0; i < AccountRecoveryService.MAX_CODE_ATTEMPTS; i++) {
                postJson("/api/auth/verify-email", "{\"email\":\"mina@example.com\",\"code\":\"" + wrong + "\"}").andExpect(status().isBadRequest());
            }
            // Even the right code fails once the attempt limit is used up.
            postJson("/api/auth/verify-email", "{\"email\":\"mina@example.com\",\"code\":\"" + code + "\"}").andExpect(status().isBadRequest());

            postJson("/api/auth/resend-verification", "{\"email\":\"mina@example.com\"}").andExpect(status().isTooManyRequests());
            tokens.findAll().forEach(token -> { token.backdate(120); tokens.save(token); });
            clearInvocations(mail);
            postJson("/api/auth/resend-verification", "{\"email\":\"mina@example.com\"}").andExpect(status().isOk());
            String fresh = find("code is (\\d{6})", lastEmail());
            postJson("/api/auth/verify-email", "{\"email\":\"mina@example.com\",\"code\":\"" + fresh + "\"}").andExpect(status().isOk());

            // Unknown addresses get the same success response and no email.
            clearInvocations(mail);
            postJson("/api/auth/resend-verification", "{\"email\":\"nobody@example.com\"}").andExpect(status().isOk());
            verify(mail, never()).send(any(SimpleMailMessage.class));
        }

        @Test
        void passwordResetLinkWorksOnceAndExpires() throws Exception {
            register("mina@example.com").andExpect(status().isCreated());
            clearInvocations(mail);
            postJson("/api/auth/forgot-password", "{\"email\":\"mina@example.com\"}").andExpect(status().isOk());
            String token = find("reset-password\\?token=([A-Za-z0-9_-]+)", lastEmail());
            assertNotNull(token);

            postJson("/api/auth/reset-password", "{\"token\":\"" + token + "\",\"password\":\"brand-new-pass\"}").andExpect(status().isOk());
            postJson("/api/auth/reset-password", "{\"token\":\"" + token + "\",\"password\":\"another-pass-1\"}").andExpect(status().isBadRequest());
            // Resetting through the emailed link also confirms the address.
            postJson("/api/auth/login", "{\"email\":\"mina@example.com\",\"password\":\"brand-new-pass\"}").andExpect(status().isOk());
            postJson("/api/auth/login", "{\"email\":\"mina@example.com\",\"password\":\"correct-horse\"}").andExpect(status().isUnauthorized());

            // Expired links are refused.
            tokens.findAll().forEach(t -> { t.backdate(AccountRecoveryService.RESET_MINUTES * 60L + 120); tokens.save(t); });
            clearInvocations(mail);
            postJson("/api/auth/forgot-password", "{\"email\":\"mina@example.com\"}").andExpect(status().isOk());
            String second = find("reset-password\\?token=([A-Za-z0-9_-]+)", lastEmail());
            tokens.findAll().forEach(t -> { t.backdate(AccountRecoveryService.RESET_MINUTES * 60L + 120); tokens.save(t); });
            postJson("/api/auth/reset-password", "{\"token\":\"" + second + "\",\"password\":\"brand-new-pass2\"}").andExpect(status().isBadRequest());

            // Unknown emails look the same as known ones.
            clearInvocations(mail);
            postJson("/api/auth/forgot-password", "{\"email\":\"nobody@example.com\"}").andExpect(status().isOk());
            verify(mail, never()).send(any(SimpleMailMessage.class));
        }

        @Test
        void reportsDeliveryFailures() throws Exception {
            register("mina@example.com").andExpect(status().isCreated());
            doThrow(new MailSendException("smtp down")).when(mail).send(any(SimpleMailMessage.class));
            postJson("/api/auth/forgot-password", "{\"email\":\"mina@example.com\"}")
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.error").value(org.hamcrest.Matchers.containsString("couldn't send")));
        }
    }
}
