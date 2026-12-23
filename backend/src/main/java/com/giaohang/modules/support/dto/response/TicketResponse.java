package com.giaohang.modules.support.dto.response;

import com.giaohang.modules.support.entity.SupportTicket;
import com.giaohang.modules.support.entity.TicketPriority;
import com.giaohang.modules.support.entity.TicketStatus;

import java.time.Instant;
import java.util.UUID;

public record TicketResponse(
        UUID id,
        String ticketCode,
        UUID orderId,
        String orderCode,
        UUID customerId,
        String customerName,
        String customerEmail,
        String subject,
        String description,
        TicketPriority priority,
        TicketStatus status,
        String adminNote,
        Instant resolvedAt,
        Instant createdAt,
        Instant updatedAt
) {

    public static TicketResponse from(SupportTicket ticket) {
        return new TicketResponse(
                ticket.getId(),
                ticket.getTicketCode(),
                ticket.getOrder().getId(),
                ticket.getOrder().getOrderCode(),
                ticket.getCustomer().getId(),
                ticket.getCustomer().getFullName(),
                ticket.getCustomer().getEmail(),
                ticket.getSubject(),
                ticket.getDescription(),
                ticket.getPriority(),
                ticket.getStatus(),
                ticket.getAdminNote(),
                ticket.getResolvedAt(),
                ticket.getCreatedAt(),
                ticket.getUpdatedAt()
        );
    }
}
