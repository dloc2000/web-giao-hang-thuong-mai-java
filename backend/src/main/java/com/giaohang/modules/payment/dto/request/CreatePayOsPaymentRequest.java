package com.giaohang.modules.payment.dto.request;

import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record CreatePayOsPaymentRequest(
        @NotNull(message = "Mã đơn hàng không được để trống")
        UUID orderId
) {
}
