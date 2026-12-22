package com.giaohang.modules.product.dto.request;

import com.giaohang.modules.product.entity.ProductStatus;
import jakarta.validation.constraints.NotNull;

public record UpdateProductStatusRequest(
        @NotNull(message = "Trạng thái sản phẩm là bắt buộc")
        ProductStatus status
) {
}
