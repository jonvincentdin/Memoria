package com.csit321g1.lukydizy.memoria.sharing;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

import jakarta.servlet.http.HttpSession;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.csit321g1.lukydizy.memoria.notes.NoteEntity;
import com.csit321g1.lukydizy.memoria.notes.NoteRepository;
import com.csit321g1.lukydizy.memoria.quizzes.QuizEntity;
import com.csit321g1.lukydizy.memoria.quizzes.QuizRepository;
import com.csit321g1.lukydizy.memoria.reviewers.ReviewerEntity;
import com.csit321g1.lukydizy.memoria.reviewers.ReviewerRepository;
import com.csit321g1.lukydizy.memoria.users.UserEntity;
import com.csit321g1.lukydizy.memoria.users.UserRepository;
import com.csit321g1.lukydizy.memoria.workbench.WorkbenchRecord;
import com.csit321g1.lukydizy.memoria.workbench.WorkbenchRepository;

import tools.jackson.core.type.TypeReference;
import tools.jackson.databind.ObjectMapper;

/** Public links, per-user invitations and Book publishing. Every check runs on the server. */
@Service
public class SharingService {

    static final Set<String> TYPES = Set.of("NOTE", "REVIEWER", "QUIZ");
    private static final String NOT_FOUND = "This item isn't available.";

    /** A shareable item, resolved with its real owner. */
    record Resource(String type, String id, String ownerId, String title, String content, String questionsJson, boolean archived) {}

    private final SecureRandom random = new SecureRandom();
    private final ResourceShareRepository shares;
    private final PublicLinkRepository links;
    private final BookShareRepository books;
    private final BookMemberRepository members;
    private final NoteRepository notes;
    private final ReviewerRepository reviewers;
    private final QuizRepository quizzes;
    private final UserRepository users;
    private final WorkbenchRepository workbench;
    private final PasswordEncoder encoder;
    private final ObjectMapper mapper;
    private final String baseUrl;

    public SharingService(ResourceShareRepository shares, PublicLinkRepository links, BookShareRepository books,
        BookMemberRepository members, NoteRepository notes, ReviewerRepository reviewers, QuizRepository quizzes,
        UserRepository users, WorkbenchRepository workbench, PasswordEncoder encoder, ObjectMapper mapper,
        @Value("${app.base-url:http://localhost:5173}") String baseUrl) {
        this.shares = shares;
        this.links = links;
        this.books = books;
        this.members = members;
        this.notes = notes;
        this.reviewers = reviewers;
        this.quizzes = quizzes;
        this.users = users;
        this.workbench = workbench;
        this.encoder = encoder;
        this.mapper = mapper;
        this.baseUrl = baseUrl.replaceAll("/+$", "");
    }

    // ---------------------------------------------------------------- resources

    static String type(String value) {
        String type = value == null ? "" : value.trim().toUpperCase(Locale.ROOT);
        if (!TYPES.contains(type)) throw new SharingException(HttpStatus.BAD_REQUEST, "Choose a note, study guide or quiz.");
        return type;
    }

    Optional<Resource> find(String type, String id) {
        if (id == null) return Optional.empty();
        return switch (type) {
            case "NOTE" -> notes.findById(id).map((NoteEntity n) -> new Resource(type, id, n.getUser().getId(), n.getTitle(), n.getContent(), null, n.isArchived()));
            case "REVIEWER" -> reviewers.findById(id).map((ReviewerEntity r) -> new Resource(type, id, r.getUser().getId(), r.getTitle(), r.getContent(), null, false));
            default -> quizzes.findById(id).map((QuizEntity q) -> new Resource(type, id, q.getUser().getId(), q.getTitle(), null, q.getQuestions(), false));
        };
    }

    /** Only the owner may change who has access; others get the same 404 as a missing item. */
    private Resource owned(String type, String id, String userId) {
        return find(type(type), id).filter(resource -> resource.ownerId().equals(userId))
            .orElseThrow(() -> new SharingException(HttpStatus.NOT_FOUND, NOT_FOUND));
    }

    private static Map<String, Object> person(UserEntity user) {
        return Map.of("id", user.getId(), "name", user.getName(), "email", user.getEmail());
    }

    private Map<String, Object> shareView(ResourceShareEntity share) {
        UserEntity user = users.findById(share.getGranteeId()).orElse(null);
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", share.getId());
        row.put("permission", share.getPermission());
        row.put("user", user == null ? Map.of("id", share.getGranteeId(), "name", "Deleted user", "email", "") : person(user));
        return row;
    }

    @Transactional(readOnly = true)
    public List<Map<String, Object>> listShares(String userId, String type, String id) {
        Resource resource = owned(type, id, userId);
        return shares.findByResourceTypeAndResourceIdOrderByCreatedAtAsc(resource.type(), resource.id()).stream().map(this::shareView).toList();
    }

    private UserEntity userByEmail(String email) {
        String normalized = email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
        if (normalized.isBlank()) throw new SharingException(HttpStatus.BAD_REQUEST, "Enter the person's email address.");
        return users.findByEmail(normalized).orElseThrow(() -> new SharingException(HttpStatus.NOT_FOUND,
            "No Memoria account uses that email. Ask them to sign up first, then invite them again."));
    }

    @Transactional
    public Map<String, Object> grant(String userId, String type, String id, String email, String permission) {
        Resource resource = owned(type, id, userId);
        String level = "VIEW".equalsIgnoreCase(permission) ? "VIEW" : "EDIT";
        UserEntity grantee = userByEmail(email);
        if (grantee.getId().equals(userId)) throw new SharingException(HttpStatus.BAD_REQUEST, "You already own this item.");
        ResourceShareEntity share = shares.findByResourceTypeAndResourceIdAndGranteeId(resource.type(), resource.id(), grantee.getId())
            .orElseGet(() -> new ResourceShareEntity(userId, resource.type(), resource.id(), grantee.getId(), level));
        share.setPermission(level);
        return shareView(shares.save(share));
    }

    @Transactional
    public void revoke(String userId, String type, String id, String shareId) {
        Resource resource = owned(type, id, userId);
        ResourceShareEntity share = shares.findById(shareId == null ? "" : shareId)
            .filter(row -> row.getResourceType().equals(resource.type()) && row.getResourceId().equals(resource.id()))
            .orElseThrow(() -> new SharingException(HttpStatus.NOT_FOUND, "That person no longer has access."));
        shares.delete(share);
    }

    /** Lets the UI decide between owner, editor and viewer controls. */
    @Transactional(readOnly = true)
    public Map<String, Object> access(String userId, String type, String id) {
        Optional<Resource> resource = find(type(type), id);
        String permission = "NONE";
        if (resource.isPresent()) {
            if (resource.get().ownerId().equals(userId)) permission = "OWNER";
            else permission = shares.findByResourceTypeAndResourceIdAndGranteeId(resource.get().type(), id, userId).map(ResourceShareEntity::getPermission).orElse("NONE");
        }
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("permission", permission);
        if (!"NONE".equals(permission)) {
            result.put("ownerId", resource.get().ownerId());
            result.put("ownerName", users.findById(resource.get().ownerId()).map(UserEntity::getName).orElse("A Memoria user"));
        }
        return result;
    }

    private String token() {
        byte[] bytes = new byte[24];
        random.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    @Transactional(readOnly = true)
    public Map<String, Object> publicLink(String userId, String type, String id) {
        Resource resource = owned(type, id, userId);
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("url", links.findByResourceTypeAndResourceId(resource.type(), resource.id()).map(link -> baseUrl + "/s/" + link.getToken()).orElse(null));
        return result;
    }

    @Transactional
    public Map<String, Object> createPublicLink(String userId, String type, String id) {
        Resource resource = owned(type, id, userId);
        if (resource.archived()) throw new SharingException(HttpStatus.BAD_REQUEST, "Restore this item from the archive before sharing it.");
        PublicLinkEntity link = links.findByResourceTypeAndResourceId(resource.type(), resource.id())
            .orElseGet(() -> links.save(new PublicLinkEntity(token(), userId, resource.type(), resource.id())));
        return Map.of("url", baseUrl + "/s/" + link.getToken());
    }

    @Transactional
    public void deletePublicLink(String userId, String type, String id) {
        Resource resource = owned(type, id, userId);
        links.findByResourceTypeAndResourceId(resource.type(), resource.id()).ifPresent(links::delete);
    }

    private List<Object> questions(String json) {
        return json == null ? List.of() : mapper.readValue(json, new TypeReference<List<Object>>() {});
    }

    /** What an anonymous visitor sees through a public link: content only, never other account data. */
    @Transactional(readOnly = true)
    public Map<String, Object> publicResource(String token) {
        PublicLinkEntity link = links.findByToken(token == null ? "" : token).orElseThrow(() -> new SharingException(HttpStatus.NOT_FOUND, NOT_FOUND));
        Resource resource = find(link.getResourceType(), link.getResourceId())
            .filter(item -> item.ownerId().equals(link.getOwnerId()) && !item.archived())
            .orElseThrow(() -> new SharingException(HttpStatus.NOT_FOUND, NOT_FOUND));
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("kind", resource.type());
        result.put("title", resource.title());
        result.put("content", resource.content());
        result.put("questions", questions(resource.questionsJson()));
        result.put("ownerName", users.findById(resource.ownerId()).map(UserEntity::getName).orElse("A Memoria member"));
        return result;
    }

    /** Items and Books other people shared with this user, for the "Shared with me" page. */
    @Transactional(readOnly = true)
    public Map<String, Object> incoming(String userId) {
        List<Map<String, Object>> items = new ArrayList<>();
        for (ResourceShareEntity share : shares.findByGranteeIdOrderByCreatedAtDesc(userId)) {
            Optional<Resource> resource = find(share.getResourceType(), share.getResourceId());
            if (resource.isEmpty()) continue;
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", share.getId());
            row.put("resourceType", share.getResourceType());
            row.put("resourceId", share.getResourceId());
            row.put("title", resource.get().title());
            row.put("permission", share.getPermission());
            row.put("createdAt", share.getCreatedAt());
            row.put("owner", users.findById(share.getOwnerId()).map(SharingService::person).orElse(Map.of("name", "A Memoria user", "email", "")));
            items.add(row);
        }
        List<Map<String, Object>> bookRows = new ArrayList<>();
        for (BookMemberEntity member : members.findByUserIdOrderByCreatedAtDesc(userId)) {
            Optional<Map<String, Object>> book = bookDocument(member.getBookId(), member.getOwnerId());
            Optional<BookShareEntity> state = books.findByBookId(member.getBookId());
            if (book.isEmpty() || state.isEmpty()) continue;
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("id", member.getId());
            row.put("permission", member.getPermission());
            row.put("createdAt", member.getCreatedAt());
            row.put("collection", Map.of("id", member.getBookId(), "slug", state.get().getSlug(), "title", String.valueOf(book.get().getOrDefault("title", "Untitled Book")),
                "owner", users.findById(member.getOwnerId()).map(SharingService::person).orElse(Map.of("name", "A Memoria user", "email", "")),
                "_count", Map.of("items", book.get().get("items") instanceof List<?> list ? list.size() : 0)));
            bookRows.add(row);
        }
        return Map.of("shares", items, "books", bookRows);
    }

    // ---------------------------------------------------------------- books

    private Optional<Map<String, Object>> bookDocument(String bookId, String ownerId) {
        return workbench.findByIdAndOwnerIdAndKind(bookId, ownerId, "shareCollection").map(this::readDocument);
    }

    private Map<String, Object> readDocument(WorkbenchRecord record) {
        return mapper.readValue(record.getContent(), new TypeReference<Map<String, Object>>() {});
    }

    /** Loads the owner's Book and creates its sharing row on first use, using the Book's own slug. */
    private BookShareEntity ownedBook(String userId, String bookId) {
        Map<String, Object> document = bookDocument(bookId, userId).orElseThrow(() -> new SharingException(HttpStatus.NOT_FOUND, "Book not found."));
        return books.findByBookId(bookId).orElseGet(() -> {
            Object slug = document.get("slug");
            if (!(slug instanceof String value) || !value.matches("[A-Za-z0-9_-]{6,64}")) throw new SharingException(HttpStatus.BAD_REQUEST, "This Book has no valid link name.");
            if (books.findBySlug(value).isPresent()) throw new SharingException(HttpStatus.CONFLICT, "Another Book already uses this link.");
            return books.save(new BookShareEntity(bookId, userId, value));
        });
    }

    private Map<String, Object> memberView(BookMemberEntity member) {
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("id", member.getId());
        row.put("userId", member.getUserId());
        row.put("permission", member.getPermission());
        row.put("allowExport", member.isAllowExport());
        row.put("createdAt", member.getCreatedAt());
        row.put("user", users.findById(member.getUserId()).map(user -> Map.of("name", user.getName(), "email", user.getEmail())).orElse(Map.of("name", "Deleted user", "email", "")));
        return row;
    }

    private Map<String, Object> bookState(BookShareEntity state) {
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("isPublished", state.isPublished());
        result.put("passwordProtected", state.getPasswordHash() != null);
        result.put("expiresAt", state.getExpiresAt());
        result.put("allowExport", state.isAllowExport());
        result.put("linkPermission", "VIEW");
        result.put("members", members.findByBookIdOrderByCreatedAtAsc(state.getBookId()).stream().map(this::memberView).toList());
        return result;
    }

    @Transactional
    public Map<String, Object> bookSharing(String userId, String bookId) { return bookState(ownedBook(userId, bookId)); }

    /** Applies only the fields present in the request. */
    @Transactional
    public Map<String, Object> updateBook(String userId, String bookId, Map<String, Object> changes) {
        BookShareEntity state = ownedBook(userId, bookId);
        if ("EDIT".equals(changes.get("linkPermission"))) {
            throw new SharingException(HttpStatus.BAD_REQUEST, "Editing through a link isn't available yet. Links are view-only.");
        }
        if (changes.get("isPublished") instanceof Boolean published) state.setPublished(published);
        if (changes.get("allowExport") instanceof Boolean allowExport) state.setAllowExport(allowExport);
        if (changes.containsKey("password")) {
            Object password = changes.get("password");
            if (password == null || "".equals(password)) state.setPasswordHash(null);
            else if (password instanceof String value && value.length() >= 4 && value.length() <= 72) state.setPasswordHash(encoder.encode(value));
            else throw new SharingException(HttpStatus.BAD_REQUEST, "Use a password of 4 to 72 characters.");
        }
        if (changes.containsKey("expiresAt")) {
            Object expires = changes.get("expiresAt");
            if (expires == null || "".equals(expires)) state.setExpiresAt(null);
            else {
                try {
                    LocalDateTime when = OffsetDateTime.parse(String.valueOf(expires)).withOffsetSameInstant(ZoneOffset.UTC).toLocalDateTime();
                    if (!when.isAfter(LocalDateTime.now(ZoneOffset.UTC))) throw new SharingException(HttpStatus.BAD_REQUEST, "Choose an expiry time in the future.");
                    state.setExpiresAt(when);
                } catch (DateTimeParseException exception) {
                    throw new SharingException(HttpStatus.BAD_REQUEST, "Choose a valid expiry date.");
                }
            }
        }
        state.touch();
        return bookState(books.save(state));
    }

    @Transactional
    public Map<String, Object> addMember(String userId, String bookId, String email, String permission, Boolean allowExport) {
        BookShareEntity state = ownedBook(userId, bookId);
        if ("EDIT".equals(permission)) {
            throw new SharingException(HttpStatus.BAD_REQUEST, "Co-editing Books isn't available yet. Add them as a viewer; they can read and practise.");
        }
        UserEntity user = userByEmail(email);
        if (user.getId().equals(userId)) throw new SharingException(HttpStatus.BAD_REQUEST, "You already own this Book.");
        BookMemberEntity member = members.findByBookIdAndUserId(state.getBookId(), user.getId())
            .orElseGet(() -> new BookMemberEntity(state.getBookId(), userId, user.getId()));
        member.setAllowExport(Boolean.TRUE.equals(allowExport));
        return memberView(members.save(member));
    }

    @Transactional
    public Map<String, Object> updateMember(String userId, String bookId, String memberId, String permission, Boolean allowExport) {
        BookShareEntity state = ownedBook(userId, bookId);
        if ("EDIT".equals(permission)) {
            throw new SharingException(HttpStatus.BAD_REQUEST, "Co-editing Books isn't available yet. People you add can read and practise.");
        }
        BookMemberEntity member = members.findByIdAndBookId(memberId == null ? "" : memberId, state.getBookId())
            .orElseThrow(() -> new SharingException(HttpStatus.NOT_FOUND, "That person was already removed."));
        if (allowExport != null) member.setAllowExport(allowExport);
        return memberView(members.save(member));
    }

    @Transactional
    public void removeMember(String userId, String bookId, String memberId) {
        BookShareEntity state = ownedBook(userId, bookId);
        members.findByIdAndBookId(memberId == null ? "" : memberId, state.getBookId()).ifPresent(members::delete);
    }

    private static String unlockKey(String slug) { return "book-unlocked:" + slug; }

    /** Checks a Book password; success is remembered in this browser session only. */
    @Transactional(readOnly = true)
    public void unlock(String slug, String password, HttpSession session) {
        BookShareEntity state = books.findBySlug(slug == null ? "" : slug).filter(book -> book.isPublished() && !book.expired())
            .orElseThrow(() -> new SharingException(HttpStatus.NOT_FOUND, "This Book isn't available."));
        if (state.getPasswordHash() == null) return;
        if (password == null || password.length() > 72 || !encoder.matches(password, state.getPasswordHash())) {
            throw new SharingException(HttpStatus.FORBIDDEN, "That password isn't right.");
        }
        session.setAttribute(unlockKey(slug), Boolean.TRUE);
    }

    /**
     * Everything the public reader needs, built only from items the owner placed in the Book.
     * Owners and invited members can read it even when the link is off or protected.
     */
    @Transactional(readOnly = true)
    public Map<String, Object> publicBook(String slug, String viewerId, HttpSession session) {
        BookShareEntity state = books.findBySlug(slug == null ? "" : slug).orElseThrow(() -> new SharingException(HttpStatus.NOT_FOUND, "This Book isn't available."));
        Optional<BookMemberEntity> member = viewerId == null ? Optional.empty() : members.findByBookIdAndUserId(state.getBookId(), viewerId);
        boolean owner = state.getOwnerId().equals(viewerId);
        boolean privateAccess = owner || member.isPresent();
        if (!privateAccess && (!state.isPublished() || state.expired())) throw new SharingException(HttpStatus.NOT_FOUND, "This Book isn't available.");
        Map<String, Object> document = bookDocument(state.getBookId(), state.getOwnerId())
            .orElseThrow(() -> new SharingException(HttpStatus.NOT_FOUND, "This Book isn't available."));
        boolean unlocked = state.getPasswordHash() == null || privateAccess || Boolean.TRUE.equals(session != null ? session.getAttribute(unlockKey(slug)) : null);
        if (!unlocked) {
            Map<String, Object> locked = new LinkedHashMap<>();
            locked.put("passwordRequired", true);
            locked.put("title", document.getOrDefault("title", "Untitled Book"));
            return locked;
        }
        List<Map<String, Object>> items = new ArrayList<>();
        List<Map<String, Object>> noteRows = new ArrayList<>();
        List<Map<String, Object>> reviewerRows = new ArrayList<>();
        List<Map<String, Object>> quizRows = new ArrayList<>();
        if (document.get("items") instanceof List<?> list) {
            for (Object entry : list) {
                if (!(entry instanceof Map<?, ?> item)) continue;
                String type = String.valueOf(item.get("resourceType")).toUpperCase(Locale.ROOT);
                String resourceId = String.valueOf(item.get("resourceId"));
                if (!TYPES.contains(type)) continue;
                // Never trust the document's ids alone: the item must still belong to the Book owner.
                Optional<Resource> resource = find(type, resourceId).filter(found -> found.ownerId().equals(state.getOwnerId()) && !found.archived());
                if (resource.isEmpty()) continue;
                Map<String, Object> itemRow = new LinkedHashMap<>();
                itemRow.put("id", item.get("id"));
                itemRow.put("resourceType", type);
                itemRow.put("resourceId", resourceId);
                itemRow.put("subjectId", item.get("subjectId"));
                items.add(itemRow);
                Map<String, Object> row = new LinkedHashMap<>();
                row.put("id", resourceId);
                row.put("title", resource.get().title());
                row.put("description", null);
                if ("QUIZ".equals(type)) { row.put("questions", questions(resource.get().questionsJson())); quizRows.add(row); }
                else { row.put("content", resource.get().content()); ("NOTE".equals(type) ? noteRows : reviewerRows).add(row); }
            }
        }
        boolean canExport = owner || member.map(BookMemberEntity::isAllowExport).orElse(state.isAllowExport() && state.getPasswordHash() == null);
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("id", state.getBookId());
        result.put("ownerId", state.getOwnerId());
        result.put("slug", state.getSlug());
        result.put("title", document.getOrDefault("title", "Untitled Book"));
        result.put("subtitle", document.get("subtitle"));
        result.put("description", document.get("description"));
        result.put("tocTitle", document.getOrDefault("tocTitle", "Contents"));
        result.put("kind", "NOTEBOOK".equals(document.get("kind")) ? "NOTEBOOK" : "BOOK");
        result.put("subjects", document.getOrDefault("subjects", List.of()));
        result.put("ownerName", users.findById(state.getOwnerId()).map(UserEntity::getName).orElse("A Memoria user"));
        result.put("items", items);
        result.put("notes", noteRows);
        result.put("reviewers", reviewerRows);
        result.put("quizzes", quizRows);
        result.put("feedback", List.of());
        result.put("viewerUserId", viewerId);
        result.put("viewerPermission", owner ? "OWNER" : "VIEW");
        result.put("lastReadItemId", null);
        result.put("isPrivateAccess", privateAccess);
        result.put("canExport", canExport);
        return result;
    }

    @Transactional
    public void deleteBook(String userId, String bookId) {
        books.findByBookId(bookId).filter(book -> book.getOwnerId().equals(userId)).ifPresent(book -> {
            members.deleteByBookId(bookId);
            books.delete(book);
        });
    }

    /** Account deletion: remove everything this user shared and everything shared with them. */
    @Transactional
    public void deleteForUser(String userId) {
        shares.deleteByOwnerId(userId);
        shares.deleteByGranteeId(userId);
        links.deleteByOwnerId(userId);
        members.deleteByOwnerId(userId);
        members.deleteByUserId(userId);
        books.deleteByOwnerId(userId);
    }
}
