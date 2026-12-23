package com.giaohang.modules.support.dto.response;

import com.giaohang.modules.support.entity.ChatMessage;
import com.giaohang.modules.user.entity.Role;

import java.time.Instant;
import java.util.UUID;

public record ChatMessageResponse(
        UUID id,
        UUID conversationId,
        UUID senderId,
        String senderName,
        Role senderRole,
        String content,
        boolean read,
        Instant createdAt
) {

    public static ChatMessageResponse from(ChatMessage message) {
        return new ChatMessageResponse(
                message.getId(),
                message.getConversation().getId(),
                message.getSender().getId(),
                message.getSender().getFullName(),
                message.getSender().getRole(),
                message.getContent(),
                message.isRead(),
                message.getCreatedAt()
        );
    }
}
