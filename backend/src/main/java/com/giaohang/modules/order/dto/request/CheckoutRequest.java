package com.giaohang.modules.order.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CheckoutRequest(
        @NotBlank(message = "Tên người nhận không được để trống")
        @Size(max = 120, message = "Tên người nhận tối đa 120 ký tự")
        String recipientName,

        @NotBlank(message = "Số điện thoại người nhận không được để trống")
        @Size(max = 20, message = "Số điện thoại tối đa 20 ký tự")
        String recipientPhone,

        @NotBlank(message = "Địa chỉ giao hàng không được để trống")
        @Size(max = 500, message = "Địa chỉ giao hàng tối đa 500 ký tự")
        String shippingAddress,

        @Size(max = 500, message = "Ghi chú tối đa 500 ký tự")
        String note
) {
}
