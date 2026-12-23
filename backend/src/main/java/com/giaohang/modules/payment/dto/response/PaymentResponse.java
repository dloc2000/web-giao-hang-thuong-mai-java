package com.giaohang.modules.payment.dto.response;

import com.giaohang.modules.payment.entity.Payment;
import com.giaohang.modules.payment.entity.PaymentMethod;
import com.giaohang.modules.payment.entity.PaymentStatus;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.UUID;

public record PaymentResponse(
        UUID id,
        UUID orderId,
        String orderCode,
        PaymentMethod provider,
        Long payosOrderCode,
        String paymentLinkId,
        BigDecimal amount,
        String currency,
        PaymentStatus status,
        String description,
        String checkoutUrl,
        String qrCode,
        String bin,
        String accountNumber,
        String accountName,
        Instant expiresAt,
        Instant paidAt,
        Instant createdAt
) {

    public static PaymentResponse from(Payment payment) {
        return new PaymentResponse(
                payment.getId(),
                payment.getOrder().getId(),
                payment.getOrder().getOrderCode(),
                payment.getProvider(),
                payment.getPayosOrderCode(),
                payment.getPaymentLinkId(),
                payment.getAmount(),
                payment.getCurrency(),
                payment.getStatus(),
                payment.getDescription(),
                payment.getCheckoutUrl(),
                payment.getQrCode(),
                payment.getBin(),
                payment.getAccountNumber(),
                payment.getAccountName(),
                payment.getExpiresAt(),
                payment.getPaidAt(),
                payment.getCreatedAt()
        );
    }
}
