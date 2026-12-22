package com.giaohang.modules.product.dto.request;

import com.giaohang.modules.product.entity.InventoryMovementType;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record InventoryAdjustmentRequest(
        @NotNull(message = "Loại biến động kho là bắt buộc")
        InventoryMovementType movementType,

        @NotNull(message = "Số lượng thay đổi là bắt buộc")
        Integer quantityDelta,

        @Size(max = 500, message = "Ghi chú tối đa 500 ký tự")
        String note
) {
}
