package com.giaohang.modules.order.dto.response;

import com.giaohang.modules.order.entity.Order;
import com.giaohang.modules.order.entity.OrderStatus;
import com.giaohang.modules.payment.entity.PaymentMethod;
import com.giaohang.modules.payment.entity.PaymentStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record OrderResponse(
        UUID id,
        String orderCode,
        OrderStatus status,
        PaymentMethod paymentMethod,
        PaymentStatus paymentStatus,
        BigDecimal subtotalAmount,
        BigDecimal shippingFee,
        BigDecimal totalAmount,
        String recipientName,
        String recipientPhone,
        String shippingAddress,
        String note,
        UUID userId,
        String userName,
        String userEmail,
        UUID assignedShipperId,
        String assignedShipperName,
        String assignedShipperPhone,
        List<OrderItemResponse> items,
        Instant createdAt,
        Instant updatedAt
) {

    public static OrderResponse from(Order order) {
        return new OrderResponse(
                order.getId(),
                order.getOrderCode(),
                order.getStatus(),
                order.getPaymentMethod(),
                order.getPaymentStatus(),
                order.getSubtotalAmount(),
                order.getShippingFee(),
                order.getTotalAmount(),
                order.getRecipientName(),
                order.getRecipientPhone(),
                order.getShippingAddress(),
                order.getNote(),
                order.getUser().getId(),
                order.getUser().getFullName(),
                order.getUser().getEmail(),
                order.getAssignedShipper() != null ? order.getAssignedShipper().getId() : null,
                order.getAssignedShipper() != null ? order.getAssignedShipper().getFullName() : null,
                order.getAssignedShipper() != null ? order.getAssignedShipper().getPhone() : null,
                order.getItems().stream().map(OrderItemResponse::from).toList(),
                order.getCreatedAt(),
                order.getUpdatedAt()
        );
    }
}
