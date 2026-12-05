package com.campusmart.service;

import com.campusmart.exception.ResourceNotFoundException;
import com.campusmart.exception.UnauthorizedActionException;
import com.campusmart.notification.NotificationEntity;
import com.campusmart.repository.NotificationRepository;
import com.campusmart.user.UserEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;

    public NotificationService(NotificationRepository notificationRepository) {
        this.notificationRepository = notificationRepository;
    }

    @Transactional
    public void notify(UserEntity recipient, String type, String title, String message, String linkPath) {
        if (recipient == null || recipient.getId() == null) {
            return;
        }
        NotificationEntity entity = new NotificationEntity();
        entity.setRecipient(recipient);
        entity.setType(type != null ? type : "INFO");
        entity.setTitle(title != null ? title : "Campus ReLoop Alert");
        entity.setMessage(message != null ? message : "");
        entity.setLinkPath(linkPath);
        entity.setReadFlag(false);
        notificationRepository.save(entity);
    }

    @Transactional(readOnly = true)
    public NotificationsInboxDTO getInbox(UserEntity user) {
        List<NotificationDTO> items = getUserNotifications(user);
        long unread = items.stream().filter(n -> !n.read()).count();
        return new NotificationsInboxDTO(unread, items);
    }

    @Transactional(readOnly = true)
    public List<NotificationDTO> getUserNotifications(UserEntity user) {
        return notificationRepository.findByRecipientIdOrderByCreatedAtDesc(user.getId()).stream()
                .map(this::toDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public long countUnread(UserEntity user) {
        if (user == null || user.getId() == null) {
            return 0L;
        }
        return notificationRepository.countByRecipientIdAndReadFlagFalse(user.getId());
    }

    @Transactional
    public NotificationDTO markAsRead(UserEntity user, Long notificationId) {
        NotificationEntity entity = notificationRepository.findById(notificationId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found: " + notificationId));
        if (!entity.getRecipient().getId().equals(user.getId())) {
            throw new UnauthorizedActionException("You cannot modify another student's notification.");
        }
        if (!entity.isReadFlag()) {
            entity.setReadFlag(true);
            entity = notificationRepository.save(entity);
        }
        return toDto(entity);
    }

    @Transactional
    public long markAllAsRead(UserEntity user) {
        List<NotificationEntity> list = notificationRepository.findByRecipientIdOrderByCreatedAtDesc(user.getId());
        long updatedCount = 0;
        for (NotificationEntity n : list) {
            if (!n.isReadFlag()) {
                n.setReadFlag(true);
                updatedCount++;
            }
        }
        if (updatedCount > 0) {
            notificationRepository.saveAll(list);
        }
        return updatedCount;
    }

    private NotificationDTO toDto(NotificationEntity n) {
        return new NotificationDTO(
                n.getId(),
                n.getType(),
                n.getTitle(),
                n.getMessage(),
                n.getLinkPath(),
                n.isReadFlag(),
                n.getCreatedAt()
        );
    }

    public record NotificationDTO(
            Long id,
            String type,
            String title,
            String message,
            String linkPath,
            boolean read,
            LocalDateTime createdAt
    ) {}

    public record NotificationsInboxDTO(
            long unreadCount,
            List<NotificationDTO> notifications
    ) {}
}
