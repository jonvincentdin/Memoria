package com.csit321g1.lukydizy.memoria.revisions;

import java.time.Duration;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Objects;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.csit321g1.lukydizy.memoria.notes.NoteEntity;
import com.csit321g1.lukydizy.memoria.notes.NoteRepository;
import com.csit321g1.lukydizy.memoria.notifications.NotificationService;
import com.csit321g1.lukydizy.memoria.revisions.ResourceRevisionDto.RestoreRevisionResponse;
import com.csit321g1.lukydizy.memoria.revisions.ResourceRevisionDto.RevisionItem;
import com.csit321g1.lukydizy.memoria.revisions.ResourceRevisionDto.RevisionListResponse;
import com.csit321g1.lukydizy.memoria.revisions.ResourceRevisionDto.RevisionSnapshot;
import com.csit321g1.lukydizy.memoria.reviewers.ReviewerEntity;
import com.csit321g1.lukydizy.memoria.reviewers.ReviewerRepository;
import com.csit321g1.lukydizy.memoria.shared.error.InvalidRequestException;
import com.csit321g1.lukydizy.memoria.shared.error.ResourceNotFoundException;
import com.csit321g1.lukydizy.memoria.shared.security.CurrentUser;

@Service
public class ResourceRevisionService {

    public static final String TYPE_NOTE = "NOTE";
    public static final String TYPE_REVIEWER = "REVIEWER";
    static final int MAX_REVISIONS_PER_RESOURCE = 30;
    static final Duration AUTOSAVE_THROTTLE = Duration.ofMinutes(5);

    private final ResourceRevisionRepository revisions;
    private final NoteRepository notes;
    private final ReviewerRepository reviewers;
    private final NotificationService notifications;

    public ResourceRevisionService(
        ResourceRevisionRepository revisions,
        NoteRepository notes,
        ReviewerRepository reviewers,
        NotificationService notifications
    ) {
        this.revisions = revisions;
        this.notes = notes;
        this.reviewers = reviewers;
        this.notifications = notifications;
    }

    /** Records a snapshot of the previous state when title or content actually changes. */
    @Transactional
    public void recordSnapshotIfNeeded(
        String ownerId,
        String resourceType,
        String resourceId,
        String previousTitle,
        String previousContent,
        String nextTitle,
        String nextContent,
        boolean autosave
    ) {
        if (Objects.equals(previousTitle, nextTitle) && Objects.equals(previousContent, nextContent)) {
            return;
        }
        LocalDateTime now = LocalDateTime.now(ZoneOffset.UTC);
        if (autosave) {
            boolean recent = revisions
                .findFirstByOwnerIdAndResourceTypeAndResourceIdOrderByCreatedAtDesc(ownerId, resourceType, resourceId)
                .map(latest -> Duration.between(latest.getCreatedAt(), now).compareTo(AUTOSAVE_THROTTLE) < 0)
                .orElse(false);
            if (recent) {
                return;
            }
        }
        saveAndPrune(ownerId, resourceType, resourceId, previousTitle, previousContent, now);
    }

    /** Lists saved snapshots for an owned note or reviewer, newest first. */
    @Transactional(readOnly = true)
    public RevisionListResponse list(String resourceType, String resourceId) {
        String type = normalizeType(resourceType);
        if (resourceId == null || resourceId.isBlank()) {
            throw new InvalidRequestException("Resource ID is required.");
        }
        String userId = CurrentUser.id();
        ensureOwnedResourceExists(type, resourceId, userId);

        List<RevisionItem> items = revisions
            .findByOwnerIdAndResourceTypeAndResourceIdOrderByCreatedAtDesc(userId, type, resourceId)
            .stream()
            .map(this::toItem)
            .toList();
        return new RevisionListResponse(items);
    }

    /** Saves the current document state to history, then restores the selected snapshot's title and content. */
    @Transactional
    public RestoreRevisionResponse restore(String revisionId) {
        String userId = CurrentUser.id();
        ResourceRevisionEntity revision = revisions.findByIdAndOwnerId(revisionId, userId)
            .orElseThrow(() -> new ResourceNotFoundException("Revision not found."));

        LocalDateTime now = LocalDateTime.now(ZoneOffset.UTC);
        if (TYPE_NOTE.equals(revision.getResourceType())) {
            NoteEntity note = notes.findByIdAndUser_Id(revision.getResourceId(), userId)
                .orElseThrow(() -> new ResourceNotFoundException("Note not found."));
            saveAndPrune(userId, TYPE_NOTE, note.getId(), note.getTitle(), note.getContent(), now);
            note.setTitle(revision.getTitle());
            note.setContent(revision.getContent());
            notifications.notify(
                userId,
                "REVISION_RESTORED",
                "Revision restored: " + note.getTitle(),
                "Restored an earlier snapshot of your note.",
                "/notes/" + note.getId()
            );
            return new RestoreRevisionResponse(TYPE_NOTE, note.getId(), note.getTitle(), note.getContent());
        }

        if (TYPE_REVIEWER.equals(revision.getResourceType())) {
            ReviewerEntity reviewer = reviewers.findByIdAndUser_Id(revision.getResourceId(), userId)
                .orElseThrow(() -> new ResourceNotFoundException("Reviewer not found."));
            saveAndPrune(userId, TYPE_REVIEWER, reviewer.getId(), reviewer.getTitle(), reviewer.getContent(), now);
            reviewer.setTitle(revision.getTitle());
            reviewer.setContent(revision.getContent());
            notifications.notify(
                userId,
                "REVISION_RESTORED",
                "Revision restored: " + reviewer.getTitle(),
                "Restored an earlier snapshot of your study guide.",
                "/reviewers/" + reviewer.getId()
            );
            return new RestoreRevisionResponse(TYPE_REVIEWER, reviewer.getId(), reviewer.getTitle(), reviewer.getContent());
        }

        throw new InvalidRequestException("Unsupported resource type.");
    }

    /** Removes all snapshots belonging to a deleted note or reviewer. */
    @Transactional
    public void deleteForResource(String ownerId, String resourceType, String resourceId) {
        revisions.deleteByOwnerIdAndResourceTypeAndResourceId(ownerId, resourceType, resourceId);
    }

    /** Removes all snapshots belonging to a deleted user account. */
    @Transactional
    public void deleteForOwner(String ownerId) {
        revisions.deleteByOwnerId(ownerId);
    }

    private void saveAndPrune(
        String ownerId,
        String resourceType,
        String resourceId,
        String title,
        String content,
        LocalDateTime now
    ) {
        revisions.save(new ResourceRevisionEntity(ownerId, resourceType, resourceId, title, content, now));
        List<ResourceRevisionEntity> all = revisions
            .findByOwnerIdAndResourceTypeAndResourceIdOrderByCreatedAtDesc(ownerId, resourceType, resourceId);
        if (all.size() > MAX_REVISIONS_PER_RESOURCE) {
            revisions.deleteAll(all.subList(MAX_REVISIONS_PER_RESOURCE, all.size()));
        }
    }

    private void ensureOwnedResourceExists(String type, String resourceId, String userId) {
        if (TYPE_NOTE.equals(type)) {
            notes.findByIdAndUser_Id(resourceId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Note not found."));
            return;
        }
        reviewers.findByIdAndUser_Id(resourceId, userId)
            .orElseThrow(() -> new ResourceNotFoundException("Reviewer not found."));
    }

    private String normalizeType(String resourceType) {
        if (TYPE_NOTE.equals(resourceType) || TYPE_REVIEWER.equals(resourceType)) {
            return resourceType;
        }
        throw new InvalidRequestException("Resource type must be NOTE or REVIEWER.");
    }

    private RevisionItem toItem(ResourceRevisionEntity entity) {
        return new RevisionItem(
            entity.getId(),
            entity.getCreatedAt().atOffset(ZoneOffset.UTC).toString(),
            new RevisionSnapshot(entity.getTitle(), null, entity.getContent())
        );
    }
}
