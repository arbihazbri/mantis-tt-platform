package com.mantis.tt.controller;

import com.mantis.tt.User;
import com.mantis.tt.dto.NotificationCreateRequest;
import com.mantis.tt.dto.NotificationDTO;
import com.mantis.tt.service.NotificationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/notifications")
@Slf4j
@Tag(name = "Notifications", description = "Notifications utilisateurs (BF-NOTIF)")
public class NotificationController {

    @Autowired
    private NotificationService notificationService;

    @PostMapping
    @PreAuthorize("hasAnyRole('ADMIN','PROJECT_MANAGER')")
    @Operation(summary = "Créer une notification")
    public ResponseEntity<NotificationDTO> createNotification(@Valid @RequestBody NotificationCreateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(notificationService.createNotification(request));
    }

    @GetMapping("/me")
    @Operation(summary = "Mes notifications (paginé)")
    public ResponseEntity<Page<NotificationDTO>> getMyNotifications(
            Authentication authentication,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        User currentUser = (User) authentication.getPrincipal();
        Pageable pageable = PageRequest.of(page, size);
        return ResponseEntity.ok(notificationService.getNotificationsForUser(currentUser.getId(), currentUser, pageable));
    }

    @GetMapping("/me/unread")
    @Operation(summary = "Mes notifications non lues")
    public ResponseEntity<List<NotificationDTO>> getMyUnreadNotifications(Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        return ResponseEntity.ok(notificationService.getUnreadNotifications(currentUser.getId(), currentUser));
    }

    @GetMapping("/me/unread-count")
    @Operation(summary = "Nombre de notifications non lues")
    public ResponseEntity<Map<String, Long>> getMyUnreadCount(Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        return ResponseEntity.ok(Map.of("count", notificationService.countUnread(currentUser.getId(), currentUser)));
    }

    @GetMapping("/user/{userId}")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Notifications d'un utilisateur (admin)")
    public ResponseEntity<Page<NotificationDTO>> getNotificationsForUser(
            @PathVariable Long userId,
            Authentication authentication,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        User currentUser = (User) authentication.getPrincipal();
        Pageable pageable = PageRequest.of(page, size);
        return ResponseEntity.ok(notificationService.getNotificationsForUser(userId, currentUser, pageable));
    }

    @PatchMapping("/{id}/read")
    @Operation(summary = "Marquer comme lue")
    public ResponseEntity<NotificationDTO> markAsRead(@PathVariable Long id, Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        return ResponseEntity.ok(notificationService.markAsRead(id, currentUser));
    }

    @PatchMapping("/me/read-all")
    @Operation(summary = "Tout marquer comme lu")
    public ResponseEntity<Map<String, Long>> markAllAsRead(Authentication authentication) {
        User currentUser = (User) authentication.getPrincipal();
        long count = notificationService.markAllAsRead(currentUser.getId(), currentUser);
        return ResponseEntity.ok(Map.of("markedReadCount", count));
    }
}
