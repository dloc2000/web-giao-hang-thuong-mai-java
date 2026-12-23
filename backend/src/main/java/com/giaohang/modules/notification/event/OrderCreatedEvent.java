package com.giaohang.modules.notification.event;

import java.math.BigDecimal;
import java.util.UUID;

public record OrderCreatedEvent(
        UUID orderId,
        String orderCode,
        String customerEmail,
        String recipientName,
        String shippingAddress,
        BigDecimal totalAmount
) {
}
