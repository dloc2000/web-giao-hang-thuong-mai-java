package com.giaohang.modules.product.dto.request;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record AdjustStockRequest(
        @NotNull(message = "Số lượng thay đổi tồn kho không được để trống")
        Integer delta,

        @Size(max = 255, message = "Lý do tối đa 255 ký tự")
        String reason
) {
}
