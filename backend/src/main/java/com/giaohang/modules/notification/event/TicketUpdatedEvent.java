package com.giaohang.modules.notification.event;

import java.util.UUID;

public record TicketUpdatedEvent(
        UUID ticketId,
        String ticketCode,
        String orderCode,
        String customerName,
        String customerEmail,
        String subject,
        String status,
        String adminNote
) {
}
