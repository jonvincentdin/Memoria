package com.csit321g1.lukydizy.memoria.notifications;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.csit321g1.lukydizy.memoria.notifications.NotificationDto.MarkReadRequest;
import com.csit321g1.lukydizy.memoria.notifications.NotificationDto.NotificationItem;
import com.csit321g1.lukydizy.memoria.notifications.NotificationDto.NotificationListResponse;
import com.csit321g1.lukydizy.memoria.shared.error.ResourceNotFoundException;
import com.csit321g1.lukydizy.memoria.shared.security.CurrentUser;
import com.csit321g1.lukydizy.memoria.users.UserRepository;

@Service
public class NotificationService {

    private final NotificationRepository notifications;
    private final UserRepository users;

    public NotificationService(NotificationRepository notifications, UserRepository users) {
        this.notifications = notifications;
        this.users = users;
    }

    /** Delivers an in-app notification to the given owner with a safe relative link. */
    @Transactional
    public NotificationItem notify(String userId, String type, String title, String message, String href) {
        String safeTitle = truncate(title == null || title.isBlank() ? "Activity update" : title.trim(), 180);
        String safeMessage = message == null || message.isBlank() ? null : truncate(message.trim(), 500);
        String safeHref = sanitizeHref(href);
        String safeType = truncate(type == null || type.isBlank() ? "SYSTEM" : type.trim().toUpperCase(), 40);

        NotificationEntity entity = new NotificationEntity(
            users.getReferenceById(userId),
            safeType,
            safeTitle,
            safeMessage,
            safeHref,
            LocalDateTime.now(ZoneOffset.UTC)
        );
        return NotificationItem.from(notifications.save(entity));
    }

    /** Lists the current user's notifications (up to 100, newest first) and unread count. */
    @Transactional(readOnly = true)
    public NotificationListResponse list() {
        String userId = CurrentUser.id();
        List<NotificationItem> items = notifications.findTop100ByUser_IdOrderByCreatedAtDesc(userId).stream()
            .map(NotificationItem::from)
            .toList();
        long unreadCount = notifications.countByUser_IdAndReadAtIsNull(userId);
        return new NotificationListResponse(items, unreadCount);
    }

    /** Marks one owned notification (when id is provided) or all unread notifications as read. */
    @Transactional
    public NotificationListResponse markRead(MarkReadRequest request) {
        String userId = CurrentUser.id();
        LocalDateTime now = LocalDateTime.now(ZoneOffset.UTC);

        if (request != null && request.id() != null && !request.id().isBlank()) {
            NotificationEntity item = notifications.findByIdAndUser_Id(request.id().trim(), userId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found."));
            if (item.getReadAt() == null) {
                item.setReadAt(now);
                notifications.save(item);
            }
        } else {
            List<NotificationEntity> unread = notifications.findByUser_IdAndReadAtIsNull(userId);
            if (!unread.isEmpty()) {
                unread.forEach(item -> item.setReadAt(now));
                notifications.saveAll(unread);
            }
        }
        return list();
    }

    private static String sanitizeHref(String href) {
        if (href == null || href.isBlank()) return "/notifications";
        String trimmed = href.trim();
        if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return "/notifications";
        return truncate(trimmed, 300);
    }

    private static String truncate(String value, int max) {
        return value.length() <= max ? value : value.substring(0, max);
    }
}
