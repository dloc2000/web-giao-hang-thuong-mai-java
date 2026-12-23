package com.giaohang.modules.support.dto.response;

import com.giaohang.modules.support.entity.ChatConversation;
import com.giaohang.modules.support.entity.ConversationStatus;

import java.time.Instant;
import java.util.UUID;

public record ConversationResponse(
        UUID id,
        UUID customerId,
        String customerName,
        String customerEmail,
        UUID assignedAdminId,
        String assignedAdminName,
        ConversationStatus status,
        Instant lastMessageAt,
        String lastMessagePreview,
        Instant createdAt,
        Instant updatedAt
) {

    public static ConversationResponse from(ChatConversation conversation) {
        return new ConversationResponse(
                conversation.getId(),
                conversation.getCustomer().getId(),
                conversation.getCustomer().getFullName(),
                conversation.getCustomer().getEmail(),
                conversation.getAssignedAdmin() != null ? conversation.getAssignedAdmin().getId() : null,
                conversation.getAssignedAdmin() != null ? conversation.getAssignedAdmin().getFullName() : null,
                conversation.getStatus(),
                conversation.getLastMessageAt(),
                conversation.getLastMessagePreview(),
                conversation.getCreatedAt(),
                conversation.getUpdatedAt()
        );
    }
}
