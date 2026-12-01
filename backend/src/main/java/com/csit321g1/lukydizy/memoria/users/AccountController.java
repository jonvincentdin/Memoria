package com.csit321g1.lukydizy.memoria.users;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.Map;
import org.springframework.web.bind.annotation.*;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.core.context.SecurityContextHolder;
import com.csit321g1.lukydizy.memoria.revisions.ResourceRevisionService;
import com.csit321g1.lukydizy.memoria.shared.security.CurrentUser;
import com.csit321g1.lukydizy.memoria.shared.error.InvalidRequestException;
import com.csit321g1.lukydizy.memoria.workbench.WorkbenchRepository;
import com.csit321g1.lukydizy.memoria.sharing.SharingService;
import com.csit321g1.lukydizy.memoria.auth.AccountTokenRepository;
import com.csit321g1.lukydizy.memoria.ai.AiService;
import com.csit321g1.lukydizy.memoria.integrations.IntegrationService;
import com.csit321g1.lukydizy.memoria.workspaces.WorkspaceService;

@RestController @RequestMapping("/api/account")
public class AccountController {
    private final UserRepository users; private final PasswordEncoder encoder; private final WorkbenchRepository workbench; private final ResourceRevisionService revisions;
    private final SharingService sharing; private final AccountTokenRepository tokens; private final AiService ai; private final IntegrationService integrations; private final WorkspaceService workspaces;
    public AccountController(UserRepository users, PasswordEncoder encoder, WorkbenchRepository workbench, ResourceRevisionService revisions, SharingService sharing, AccountTokenRepository tokens, AiService ai, IntegrationService integrations, WorkspaceService workspaces) { this.users=users; this.encoder=encoder; this.workbench=workbench; this.revisions=revisions; this.sharing=sharing; this.tokens=tokens; this.ai=ai; this.integrations=integrations; this.workspaces=workspaces; }
    public record Update(@NotBlank @Size(max=120) String name, @NotBlank @Email @Size(max=254) String email, String currentPassword, String newPassword) {}
    public record Delete(@NotBlank String password) {}
    private void verify(UserEntity user, String password) { if(password == null || !encoder.matches(password,user.getPasswordHash())) throw new InvalidRequestException("Your current password is incorrect."); }
    @PatchMapping @Transactional
    public Map<String,Object> update(@Valid @RequestBody Update input) {
        UserEntity user = users.findById(CurrentUser.id()).orElseThrow();
        String email = input.email().trim().toLowerCase(Locale.ROOT);
        boolean newPassword = input.newPassword() != null && !input.newPassword().isBlank();
        if(!email.equals(user.getEmail()) || newPassword) verify(user,input.currentPassword());
        users.findByEmail(email).filter(other -> !other.getId().equals(user.getId())).ifPresent(other -> { throw new InvalidRequestException("This email already belongs to an account."); });
        if(newPassword) { if(input.newPassword().length()<8 || input.newPassword().getBytes(StandardCharsets.UTF_8).length>72) throw new InvalidRequestException("Use a password of at least 8 characters and at most 72 bytes."); user.setPasswordHash(encoder.encode(input.newPassword())); }
        user.setName(input.name().trim()); user.setEmail(email); users.save(user);
        return Map.of("user",new UserDto.UserProfile(user.getId(),user.getName(),user.getEmail(),user.getCreatedAt()));
    }
    @DeleteMapping @Transactional
    public Map<String,Object> delete(@Valid @RequestBody Delete input,HttpServletRequest request) {
        UserEntity user = users.findById(CurrentUser.id()).orElseThrow(); verify(user,input.password());
        revisions.deleteForOwner(user.getId()); workbench.deleteByOwnerId(user.getId());
        sharing.deleteForUser(user.getId()); tokens.deleteByUserId(user.getId()); ai.deleteForUser(user.getId()); integrations.deleteForUser(user.getId()); workspaces.deleteForUser(user.getId()); users.delete(user);
        if(request.getSession(false)!=null) request.getSession(false).invalidate(); SecurityContextHolder.clearContext(); return Map.of("ok",true);
    }
}
