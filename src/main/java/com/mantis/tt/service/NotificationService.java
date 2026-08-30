package com.mantis.tt.service;

import com.mantis.tt.Notification;
import com.mantis.tt.Ticket;
import com.mantis.tt.User;
import com.mantis.tt.dto.NotificationCreateRequest;
import com.mantis.tt.dto.NotificationDTO;
import com.mantis.tt.exception.ResourceNotFoundException;
import com.mantis.tt.repository.NotificationRepository;
import com.mantis.tt.repository.TicketRepository;
import com.mantis.tt.repository.UserRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
@Slf4j
public class NotificationService {

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private TicketRepository ticketRepository;

    @Transactional
    public NotificationDTO createNotification(NotificationCreateRequest request) {
        User user = userRepository.findById(request.getUserId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + request.getUserId()));

        Ticket ticket = null;
        if (request.getTicketId() != null) {
            ticket = ticketRepository.findById(request.getTicketId())
                    .orElseThrow(() -> new ResourceNotFoundException("Ticket not found: " + request.getTicketId()));
        }

        Notification notif = Notification.builder()
                .title(request.getTitle())
                .message(request.getMessage())
                .isRead(false)
                .user(user)
                .ticket(ticket)
                .build();
        return mapToDTO(notificationRepository.save(notif));
    }

    public void notifyUser(Long userId, String title, String message, Long ticketId) {
        try {
            NotificationCreateRequest req = NotificationCreateRequest.builder()
                    .userId(userId)
                    .title(title)
                    .message(message)
                    .ticketId(ticketId)
                    .build();
            createNotification(req);
        } catch (Exception ex) {
            log.error("Failed to send notification to user {}: {}", userId, ex.getMessage());
        }
    }

    public Page<NotificationDTO> getNotificationsForUser(Long userId, User currentUser, Pageable pageable) {
        assertCanAccessUserNotifications(userId, currentUser);
        return notificationRepository.findByUserIdOrderByCreatedAtDesc(userId, pageable)
                .map(this::mapToDTO);
    }

    public List<NotificationDTO> getUnreadNotifications(Long userId, User currentUser) {
        assertCanAccessUserNotifications(userId, currentUser);
        return notificationRepository.findByUserIdAndIsReadFalseOrderByCreatedAtDesc(userId)
                .stream()
                .map(this::mapToDTO)
                .collect(Collectors.toList());
    }

    public long countUnread(Long userId, User currentUser) {
        assertCanAccessUserNotifications(userId, currentUser);
        return notificationRepository.countByUserIdAndIsReadFalse(userId);
    }

    @Transactional
    public NotificationDTO markAsRead(Long notificationId, User currentUser) {
        Notification n = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found: " + notificationId));
        assertCanAccessUserNotifications(n.getUser().getId(), currentUser);
        if (!Boolean.TRUE.equals(n.getIsRead())) {
            n.markAsRead();
            notificationRepository.save(n);
        }
        return mapToDTO(n);
    }

    @Transactional
    public long markAllAsRead(Long userId, User currentUser) {
        assertCanAccessUserNotifications(userId, currentUser);
        List<Notification> unread = notificationRepository.findByUserIdAndIsReadFalseOrderByCreatedAtDesc(userId);
        long count = 0;
        for (Notification n : unread) {
            if (!Boolean.TRUE.equals(n.getIsRead())) {
                n.markAsRead();
                notificationRepository.save(n);
                count++;
            }
        }
        return count;
    }

    private void assertCanAccessUserNotifications(Long targetUserId, User currentUser) {
        if (currentUser == null) {
            throw new AccessDeniedException("Access denied");
        }
        if (currentUser.isAdmin()) {
            return;
        }
        if (!currentUser.getId().equals(targetUserId)) {
            throw new AccessDeniedException("Access denied to notifications");
        }
    }

    private NotificationDTO mapToDTO(Notification n) {
        return NotificationDTO.builder()
                .id(n.getId())
                .title(n.getTitle())
                .message(n.getMessage())
                .isRead(n.getIsRead())
                .createdAt(n.getCreatedAt())
                .readAt(n.getReadAt())
                .userId(n.getUser().getId())
                .ticketId(n.getTicket() != null ? n.getTicket().getId() : null)
                .build();
    }
}
