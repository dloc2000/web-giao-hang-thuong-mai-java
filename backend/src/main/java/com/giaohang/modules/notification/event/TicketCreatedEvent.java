package com.giaohang.modules.notification.event;

import java.util.UUID;

public record TicketCreatedEvent(
        UUID ticketId,
        String ticketCode,
        String orderCode,
        String customerName,
        String customerEmail,
        String subject,
        String priority
) {
}
