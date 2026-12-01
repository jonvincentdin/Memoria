package com.csit321g1.lukydizy.memoria.notifications;

import java.time.LocalDateTime;
import java.util.List;

public final class NotificationDto {

    private NotificationDto() {
    }

    public record NotificationItem(
        String id,
        String type,
        String title,
        String message,
        String href,
        LocalDateTime readAt,
        LocalDateTime createdAt
    ) {
        public static NotificationItem from(NotificationEntity entity) {
            return new NotificationItem(
                entity.getId(),
                entity.getType(),
                entity.getTitle(),
                entity.getMessage(),
                entity.getHref(),
                entity.getReadAt(),
                entity.getCreatedAt()
            );
        }
    }

    public record NotificationListResponse(
        List<NotificationItem> notifications,
        long unreadCount
    ) {
    }

    public record MarkReadRequest(String id) {
    }
}
