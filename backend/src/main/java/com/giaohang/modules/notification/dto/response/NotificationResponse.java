package com.giaohang.modules.notification.dto.response;

import com.giaohang.modules.notification.entity.Notification;
import com.giaohang.modules.notification.entity.NotificationType;
import com.giaohang.modules.notification.entity.PushStatus;

import java.time.Instant;
import java.util.UUID;

public record NotificationResponse(
        UUID id,
        NotificationType type,
        String title,
        String body,
        String linkUrl,
        String referenceType,
        UUID referenceId,
        boolean read,
        Instant readAt,
        PushStatus pushStatus,
        boolean emailSent,
        Instant createdAt
) {

    public static NotificationResponse from(Notification n) {
        return new NotificationResponse(
                n.getId(),
                n.getType(),
                n.getTitle(),
                n.getBody(),
                n.getLinkUrl(),
                n.getReferenceType(),
                n.getReferenceId(),
                n.isRead(),
                n.getReadAt(),
                n.getPushStatus(),
                n.isEmailSent(),
                n.getCreatedAt()
        );
    }
}
