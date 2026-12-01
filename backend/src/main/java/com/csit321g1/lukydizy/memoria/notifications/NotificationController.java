package com.csit321g1.lukydizy.memoria.notifications;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.csit321g1.lukydizy.memoria.notifications.NotificationDto.MarkReadRequest;
import com.csit321g1.lukydizy.memoria.notifications.NotificationDto.NotificationListResponse;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService service;

    public NotificationController(NotificationService service) {
        this.service = service;
    }

    /** GET /api/notifications: returns the signed-in user's notifications and unread count. */
    @GetMapping
    public NotificationListResponse list() {
        return service.list();
    }

    /** PATCH /api/notifications: marks a single notification (by id) or all unread notifications as read. */
    @PatchMapping
    public NotificationListResponse markRead(@RequestBody(required = false) MarkReadRequest request) {
        return service.markRead(request);
    }
}
