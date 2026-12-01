package com.csit321g1.lukydizy.memoria.workspaces;

import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.csit321g1.lukydizy.memoria.users.UserEntity;
import com.csit321g1.lukydizy.memoria.users.UserRepository;

/** Temporary shared workspaces: owner + invited editors/viewers, versioned note saves, three-day lifetime. */
@Service
public class WorkspaceService {

    static final Duration LIFETIME = Duration.ofDays(3);
    static final int MAX_NOTES = 20;
    static final int MAX_MEMBERS = 20;
    static final int MAX_OWNED = 5;
    static final int MAX_NOTE_CHARS = 100_000;

    /** A failure with a status and optional extra fields (e.g. the newer note on a conflict). */
    public static class WorkspaceException extends RuntimeException {
        final HttpStatus status;
        final Map<String, Object> details;
        WorkspaceException(HttpStatus status, String message) { this(status, message, Map.of()); }
        WorkspaceException(HttpStatus status, String message, Map<String, Object> details) { super(message); this.status = status; this.details = details; }
    }

    /** The PATCH body; only the fields its action needs are read. */
    public record Action(String action, String title, String noteId, String content, Integer version, String email, String permission, String userId) {}

    private final WorkspaceRepository workspaces;
    private final WorkspaceNoteRepository notes;
    private final WorkspaceMemberRepository members;
    private final UserRepository users;

    public WorkspaceService(WorkspaceRepository workspaces, WorkspaceNoteRepository notes, WorkspaceMemberRepository members, UserRepository users) {
        this.workspaces = workspaces;
        this.notes = notes;
        this.members = members;
        this.users = users;
    }

    private static String title(String value) {
        String title = value == null ? "" : value.trim();
        if (title.isEmpty()) throw new WorkspaceException(HttpStatus.BAD_REQUEST, "Give this a title.");
        if (title.length() > 150) throw new WorkspaceException(HttpStatus.BAD_REQUEST, "Titles can be up to 150 characters.");
        return title;
    }

    /** Returns the caller's permission, or 404 for no access and 410 once expired. */
    private String permission(WorkspaceEntity workspace, String userId) {
        String permission = workspace.getOwnerId().equals(userId) ? "OWNER"
            : members.findByWorkspaceIdAndUserId(workspace.getId(), userId).map(WorkspaceMemberEntity::getPermission).orElse(null);
        if (permission == null) throw new WorkspaceException(HttpStatus.NOT_FOUND, "Workspace not found or access removed.");
        if (workspace.expired()) throw new WorkspaceException(HttpStatus.GONE, "This workspace has expired after three days.");
        return permission;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> list(String userId) {
        Set<String> ids = new LinkedHashSet<>();
        workspaces.findByOwnerId(userId).forEach(workspace -> ids.add(workspace.getId()));
        members.findByUserId(userId).forEach(member -> ids.add(member.getWorkspaceId()));
        return workspaces.findByIdInAndExpiresAtAfterOrderByUpdatedAtDesc(ids, Instant.now()).stream().map(workspace -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", workspace.getId());
            row.put("title", workspace.getTitle());
            row.put("ownerId", workspace.getOwnerId());
            row.put("expiresAt", workspace.getExpiresAt());
            row.put("_count", Map.of("notes", notes.countByWorkspaceId(workspace.getId()), "members", members.countByWorkspaceId(workspace.getId())));
            return row;
        }).toList();
    }

    @Transactional
    public String create(String userId, String rawTitle) {
        String title = title(rawTitle);
        if (workspaces.countByOwnerIdAndExpiresAtAfter(userId, Instant.now()) >= MAX_OWNED) {
            throw new WorkspaceException(HttpStatus.CONFLICT, "You can have up to five active workspaces. Delete one before creating another.");
        }
        WorkspaceEntity workspace = workspaces.save(new WorkspaceEntity(userId, title, Instant.now().plus(LIFETIME)));
        notes.save(new WorkspaceNoteEntity(workspace.getId(), "First note"));
        return workspace.getId();
    }

    /** Returns null when the client's known version is current (the controller answers 304). */
    @Transactional(readOnly = true)
    public Map<String, Object> read(String userId, String id, String knownVersion) {
        WorkspaceEntity workspace = workspaces.findById(id).orElseThrow(() -> new WorkspaceException(HttpStatus.NOT_FOUND, "Workspace not found or access removed."));
        String permission = permission(workspace, userId);
        if (("\"" + workspace.getVersion() + "\"").equals(knownVersion)) return null;
        Map<String, Object> data = new LinkedHashMap<>();
        data.put("id", workspace.getId());
        data.put("title", workspace.getTitle());
        data.put("ownerId", workspace.getOwnerId());
        data.put("expiresAt", workspace.getExpiresAt());
        data.put("updatedAt", workspace.getUpdatedAt());
        data.put("version", workspace.getVersion());
        data.put("permission", permission);
        data.put("notes", notes.findByWorkspaceIdOrderByUpdatedAtAscIdAsc(id).stream().map(WorkspaceService::noteView).toList());
        data.put("members", members.findByWorkspaceId(id).stream().map(member -> {
            UserEntity user = users.findById(member.getUserId()).orElse(null);
            return Map.of("userId", member.getUserId(), "permission", member.getPermission(),
                "user", user == null ? Map.of("name", "Deleted user", "email", "") : Map.of("name", user.getName(), "email", user.getEmail()));
        }).toList());
        return data;
    }

    static Map<String, Object> noteView(WorkspaceNoteEntity note) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", note.getId());
        row.put("title", note.getTitle());
        row.put("content", note.getContent());
        row.put("version", note.getVersion());
        row.put("updatedAt", note.getUpdatedAt());
        return row;
    }

    /** Applies one change under a row lock so concurrent saves can't interleave. */
    @Transactional
    public Map<String, Object> change(String userId, String id, Action action) {
        String kind = action == null || action.action() == null ? "" : action.action();
        WorkspaceEntity workspace = workspaces.findForUpdate(id).orElseThrow(() -> new WorkspaceException(HttpStatus.NOT_FOUND, "Workspace not found or access removed."));
        String permission = permission(workspace, userId);
        boolean ownerOnly = Set.of("rename", "invite", "revoke").contains(kind);
        if ("VIEW".equals(permission) || (ownerOnly && !"OWNER".equals(permission))) {
            throw new WorkspaceException(HttpStatus.FORBIDDEN, "You do not have permission to make this change.");
        }
        workspace.bump();
        switch (kind) {
            case "rename" -> workspace.setTitle(title(action.title()));
            case "add-note" -> {
                if (notes.countByWorkspaceId(id) >= MAX_NOTES) throw new WorkspaceException(HttpStatus.CONFLICT, "This workspace can hold up to 20 notes.");
                return Map.of("id", notes.save(new WorkspaceNoteEntity(id, title(action.title()))).getId());
            }
            case "save-note", "delete-note" -> {
                WorkspaceNoteEntity note = notes.findByIdAndWorkspaceId(action.noteId() == null ? "" : action.noteId(), id)
                    .orElseThrow(() -> new WorkspaceException(HttpStatus.NOT_FOUND, "This note was removed. Copy your draft before leaving."));
                if (action.version() == null || note.getVersion() != action.version()) {
                    throw new WorkspaceException(HttpStatus.CONFLICT, "Someone saved a newer version. Review both versions before saving.", Map.of("currentNote", noteView(note)));
                }
                if ("delete-note".equals(kind)) {
                    notes.delete(note);
                } else {
                    String content = action.content() == null ? "" : action.content();
                    if (content.length() > MAX_NOTE_CHARS) throw new WorkspaceException(HttpStatus.BAD_REQUEST, "A workspace note can be up to 100,000 characters.");
                    note.save(title(action.title()), content);
                    return noteView(notes.save(note));
                }
            }
            case "invite" -> {
                String email = action.email() == null ? "" : action.email().trim().toLowerCase(Locale.ROOT);
                String level = "EDIT".equals(action.permission()) ? "EDIT" : "VIEW";
                UserEntity user = users.findByEmail(email).orElseThrow(() -> new WorkspaceException(HttpStatus.NOT_FOUND, "Ask this person to create a Memoria account first, then invite them again."));
                if (user.getId().equals(workspace.getOwnerId())) throw new WorkspaceException(HttpStatus.BAD_REQUEST, "The owner already has full access.");
                WorkspaceMemberEntity member = members.findByWorkspaceIdAndUserId(id, user.getId()).orElse(null);
                if (member == null) {
                    if (members.countByWorkspaceId(id) >= MAX_MEMBERS) throw new WorkspaceException(HttpStatus.CONFLICT, "A workspace can have up to 20 collaborators.");
                    member = new WorkspaceMemberEntity(id, user.getId(), level);
                }
                member.setPermission(level);
                members.save(member);
            }
            case "revoke" -> members.findByWorkspaceIdAndUserId(id, action.userId() == null ? "" : action.userId()).ifPresent(members::delete);
            default -> throw new WorkspaceException(HttpStatus.BAD_REQUEST, "Unknown workspace action.");
        }
        return Map.of("id", id);
    }

    /** Owner only: removes the workspace, its notes and its members for everyone. */
    @Transactional
    public void delete(String userId, String id) {
        WorkspaceEntity workspace = workspaces.findForUpdate(id).orElseThrow(() -> new WorkspaceException(HttpStatus.NOT_FOUND, "Workspace not found or access removed."));
        if (!"OWNER".equals(permission(workspace, userId))) throw new WorkspaceException(HttpStatus.FORBIDDEN, "Only the owner can delete this workspace.");
        notes.deleteByWorkspaceId(id);
        members.deleteByWorkspaceId(id);
        workspaces.delete(workspace);
    }

    /** Account deletion removes owned workspaces and memberships. */
    @Transactional
    public void deleteForUser(String userId) {
        for (WorkspaceEntity workspace : workspaces.findByOwnerId(userId)) {
            notes.deleteByWorkspaceId(workspace.getId());
            members.deleteByWorkspaceId(workspace.getId());
            workspaces.delete(workspace);
        }
        members.deleteByUserId(userId);
    }
}
