package com.csit321g1.lukydizy.memoria.notes;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.csit321g1.lukydizy.memoria.notes.NoteDto.NoteRequest;
import com.csit321g1.lukydizy.memoria.notes.NoteDto.NoteResponse;
import com.csit321g1.lukydizy.memoria.notifications.NotificationService;
import com.csit321g1.lukydizy.memoria.revisions.ResourceRevisionService;
import com.csit321g1.lukydizy.memoria.reviewers.ReviewerNoteRepository;
import com.csit321g1.lukydizy.memoria.shared.error.ResourceInUseException;
import com.csit321g1.lukydizy.memoria.shared.error.ResourceNotFoundException;
import com.csit321g1.lukydizy.memoria.shared.security.CurrentUser;
import com.csit321g1.lukydizy.memoria.users.UserRepository;

@Service
public class NoteService {

    // Field injection keeps the existing constructor stable; shares grant non-owners access.
    @org.springframework.beans.factory.annotation.Autowired
    private com.csit321g1.lukydizy.memoria.sharing.ResourceShareRepository shares;


    private final NoteRepository notes;
    private final ReviewerNoteRepository reviewerNotes;
    private final UserRepository users;
    private final ResourceRevisionService revisions;
    private final NotificationService notifications;

    /** Creates the service with its repositories. */
    public NoteService(
        NoteRepository notes,
        ReviewerNoteRepository reviewerNotes,
        UserRepository users,
        ResourceRevisionService revisions,
        NotificationService notifications
    ) {
        this.notes = notes;
        this.reviewerNotes = reviewerNotes;
        this.users = users;
        this.revisions = revisions;
        this.notifications = notifications;
    }

    /** Creates a note for the logged-in user; clients cannot choose its owner or source type. */
    @Transactional
    public NoteResponse create(NoteRequest request) {
        String userId = CurrentUser.id();
        NoteEntity note = notes.save(new NoteEntity(
            users.getReferenceById(userId),
            request.title().trim(),
            request.content(),
            "MANUAL",
            LocalDateTime.now(ZoneOffset.UTC)
        ));
        return toResponse(note);
    }

    /** Creates an imported note for the logged-in user and preserves its source filename. */
    @Transactional
    public NoteResponse createImported(String title, String content, String sourceFilename) {
        String userId = CurrentUser.id();
        NoteEntity note = notes.save(new NoteEntity(
            users.getReferenceById(userId),
            title,
            content,
            "IMPORT",
            sourceFilename,
            LocalDateTime.now(ZoneOffset.UTC)
        ));
        notifications.notify(
            userId,
            "NOTE_IMPORTED",
            "Note imported: " + note.getTitle(),
            "Extracted from " + sourceFilename + ". Ready to review or edit.",
            "/notes/" + note.getId()
        );
        return toResponse(note);
    }

    /** Lists only the logged-in user's active or archived notes, newest first. */
    @Transactional(readOnly = true)
    public List<NoteResponse> list(boolean archived) {
        String userId = CurrentUser.id();
        List<NoteEntity> found = archived
            ? notes.findByUser_IdAndArchivedTrueOrderByArchivedAtDescCreatedAtDesc(userId)
            : notes.findByUser_IdAndArchivedFalseOrderByCreatedAtDesc(userId);
        return found.stream()
            .map(this::toResponse)
            .toList();
    }

    /** Returns an owned note; another user's note is indistinguishable from a missing note. */
    @Transactional(readOnly = true)
    public NoteResponse get(String id) {
        return toResponse(findAccessible(id, CurrentUser.id(), false));
    }

    /** Replaces the title and content of an owned note. */
    @Transactional
    public NoteResponse update(String id, NoteRequest request) {
        return update(id, request, false);
    }

    /** Replaces the title and content of an owned note and snapshots the prior version when changed. */
    @Transactional
    public NoteResponse update(String id, NoteRequest request, boolean autosave) {
        NoteEntity note = findAccessible(id, CurrentUser.id(), true);
        String nextTitle = request.title().trim();
        // Revisions belong to the owner, so shared edits appear in the owner's history.
        revisions.recordSnapshotIfNeeded(
            note.getUser().getId(),
            ResourceRevisionService.TYPE_NOTE,
            note.getId(),
            note.getTitle(),
            note.getContent(),
            nextTitle,
            request.content(),
            autosave
        );
        note.setTitle(nextTitle);
        note.setContent(request.content());
        return toResponse(note);
    }

    /** Archives an owned note so it is separated from active notes. */
    @Transactional
    public NoteResponse archive(String id) {
        NoteEntity note = findOwned(id, CurrentUser.id());
        if (!note.isArchived()) {
            note.setArchived(true);
            note.setArchivedAt(LocalDateTime.now(ZoneOffset.UTC));
        }
        return toResponse(note);
    }

    /** Restores an archived owned note back to active notes. */
    @Transactional
    public NoteResponse restore(String id) {
        NoteEntity note = findOwned(id, CurrentUser.id());
        if (note.isArchived()) {
            note.setArchived(false);
            note.setArchivedAt(null);
        }
        return toResponse(note);
    }

    /** Deletes an owned note unless a reviewer still links to it. */
    @Transactional
    public void delete(String id) {
        NoteEntity note = findOwned(id, CurrentUser.id());
        long reviewerCount = reviewerNotes.countByNote_Id(note.getId());
        if (reviewerCount > 0) {
            throw new ResourceInUseException(
                "This note is linked to " + reviewerCount + (reviewerCount == 1 ? " reviewer" : " reviewers")
                    + ". Remove it from those reviewers before deleting it."
            );
        }
        revisions.deleteForResource(CurrentUser.id(), ResourceRevisionService.TYPE_NOTE, note.getId());
        notes.delete(note);
    }


    /** Loads a note the user owns, or one shared with them (edit=true requires EDIT access); otherwise 404. */
    private NoteEntity findAccessible(String id, String userId, boolean edit) {
        return notes.findById(id)
            .filter(item -> item.getUser().getId().equals(userId)
                || shares.hasAccess("NOTE", id, userId, edit))
            .orElseThrow(() -> new ResourceNotFoundException("Note not found."));
    }

    /** Finds a note owned by the user; missing and foreign notes both return 404. */
    private NoteEntity findOwned(String id, String userId) {
        return notes.findByIdAndUser_Id(id, userId)
            .orElseThrow(() -> new ResourceNotFoundException("Note not found."));
    }

    /** Converts the entity into the API response shape. */
    private NoteResponse toResponse(NoteEntity note) {
        return new NoteResponse(
            note.getId(),
            note.getTitle(),
            note.getContent(),
            note.getSourceType(),
            note.getSourceFilename(),
            note.isArchived(),
            note.getArchivedAt(),
            note.getCreatedAt()
        );
    }
}
