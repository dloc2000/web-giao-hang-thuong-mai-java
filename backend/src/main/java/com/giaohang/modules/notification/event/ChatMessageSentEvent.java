package com.giaohang.modules.notification.event;

import com.giaohang.modules.user.entity.Role;

import java.util.UUID;

public record ChatMessageSentEvent(
        UUID conversationId,
        UUID messageId,
        UUID senderId,
        String senderName,
        Role senderRole,
        UUID customerId,
        UUID assignedAdminId,
        String preview
) {
}
