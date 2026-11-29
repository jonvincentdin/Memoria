package com.csit321g1.lukydizy.memoria.users;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import java.time.LocalDateTime;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.security.crypto.password.PasswordEncoder;
@SpringBootTest @AutoConfigureMockMvc @ActiveProfiles("test")
class AccountTests {
    @Autowired MockMvc mvc; @Autowired UserRepository users; @Autowired PasswordEncoder encoder;
    private UserEntity account() { return users.save(new UserEntity("Learner",UUID.randomUUID()+"@example.test",encoder.encode("study-password"),LocalDateTime.now())); }
    @Test void changesProfileAndProtectsSensitiveChangesWithCurrentPassword() throws Exception {
        UserEntity owner=account();
        mvc.perform(patch("/api/account").header("Origin","http://localhost:5173").with(user(owner.getId())).with(csrf()).contentType("application/json").content("{\"name\":\"Mina\",\"email\":\""+owner.getEmail()+"\"}")).andExpect(status().isOk()).andExpect(jsonPath("$.user.name").value("Mina")).andExpect(jsonPath("$.user.passwordHash").doesNotExist());
        mvc.perform(patch("/api/account").with(user(owner.getId())).with(csrf()).contentType("application/json").content("{\"name\":\"Mina\",\"email\":\""+owner.getEmail()+"\",\"newPassword\":\"new-study-password\",\"currentPassword\":\"wrong\"}")).andExpect(status().isBadRequest());
        assertTrue(encoder.matches("study-password",users.findById(owner.getId()).orElseThrow().getPasswordHash()));
        mvc.perform(patch("/api/account").with(user(owner.getId())).with(csrf()).contentType("application/json").content("{\"name\":\"Mina\",\"email\":\""+owner.getEmail()+"\",\"newPassword\":\"new-study-password\",\"currentPassword\":\"study-password\"}")).andExpect(status().isOk());
        assertTrue(encoder.matches("new-study-password",users.findById(owner.getId()).orElseThrow().getPasswordHash()));
    }
    @Test void deletionRequiresPasswordAndOnlyDeletesCurrentAccount() throws Exception {
        UserEntity owner=account(),other=account();
        mvc.perform(delete("/api/account").with(user(owner.getId())).with(csrf()).contentType("application/json").content("{\"password\":\"wrong\"}")).andExpect(status().isBadRequest());
        assertTrue(users.existsById(owner.getId()));
        mvc.perform(delete("/api/account").with(user(owner.getId())).with(csrf()).contentType("application/json").content("{\"password\":\"study-password\"}")).andExpect(status().isOk());
        assertFalse(users.existsById(owner.getId())); assertTrue(users.existsById(other.getId()));
    }
}
