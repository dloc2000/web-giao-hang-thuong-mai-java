package com.giaohang.modules.payment.dto.request;

import jakarta.validation.constraints.Size;

public record CancelPaymentRequest(
        @Size(max = 255, message = "Lý do hủy tối đa 255 ký tự")
        String reason
) {
}
