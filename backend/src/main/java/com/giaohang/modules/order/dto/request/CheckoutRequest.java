package com.giaohang.modules.order.dto.request;

import com.giaohang.modules.payment.entity.PaymentMethod;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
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
        String note,

        @Size(max = 100, message = "Tỉnh/Thành phố tối đa 100 ký tự")
        String province,

        @Size(max = 100, message = "Quận/Huyện tối đa 100 ký tự")
        String district,

        @Size(max = 100, message = "Phường/Xã tối đa 100 ký tự")
        String ward,

        @Pattern(regexp = "^(road|fly)?$", message = "Phương thức vận chuyển chỉ hỗ trợ 'road' hoặc 'fly'")
        String transport,

        PaymentMethod paymentMethod
) {
    public CheckoutRequest(String recipientName, String recipientPhone, String shippingAddress, String note) {
        this(recipientName, recipientPhone, shippingAddress, note, null, null, null, null, PaymentMethod.COD);
    }
}
