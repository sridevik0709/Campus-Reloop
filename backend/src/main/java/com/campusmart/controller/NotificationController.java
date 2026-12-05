package com.campusmart.controller;

import com.campusmart.service.AuthService;
import com.campusmart.service.NotificationService;
import com.campusmart.user.UserEntity;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationService notificationService;
    private final AuthService authService;

    public NotificationController(NotificationService notificationService, AuthService authService) {
        this.notificationService = notificationService;
        this.authService = authService;
    }

    @GetMapping
    public ResponseEntity<NotificationService.NotificationsInboxDTO> getNotifications(
            @RequestHeader(value = "Authorization", required = false) String authHeader
    ) {
        UserEntity user = authService.requireUser(authHeader);
        return ResponseEntity.ok(notificationService.getInbox(user));
    }

    @PatchMapping("/{id:\\d+}/read")
    public ResponseEntity<NotificationService.NotificationDTO> markAsRead(
            @RequestHeader(value = "Authorization", required = false) String authHeader,
            @PathVariable Long id
    ) {
        UserEntity user = authService.requireUser(authHeader);
        return ResponseEntity.ok(notificationService.markAsRead(user, id));
    }

    @PatchMapping("/read-all")
    public ResponseEntity<Map<String, Object>> markAllAsRead(
            @RequestHeader(value = "Authorization", required = false) String authHeader
    ) {
        UserEntity user = authService.requireUser(authHeader);
        long markedCount = notificationService.markAllAsRead(user);
        return ResponseEntity.ok(Map.of("markedReadCount", markedCount));
    }
}
