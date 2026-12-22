package com.giaohang.modules.product.dto.request;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.UUID;

public record ProductRequest(
        @NotBlank(message = "Tên sản phẩm không được để trống")
        @Size(max = 200, message = "Tên sản phẩm tối đa 200 ký tự")
        String name,

        @Size(max = 220, message = "Slug tối đa 220 ký tự")
        String slug,

        @NotBlank(message = "Mã SKU không được để trống")
        @Size(max = 64, message = "Mã SKU tối đa 64 ký tự")
        String sku,

        String description,

        @NotNull(message = "Giá sản phẩm không được để trống")
        @DecimalMin(value = "0.01", message = "Giá sản phẩm phải lớn hơn 0")
        BigDecimal price,

        @Min(value = 0, message = "Số lượng tồn kho không được âm")
        Integer stockQuantity,

        @Size(max = 500, message = "Đường dẫn ảnh tối đa 500 ký tự")
        String imageUrl,

        @NotNull(message = "Danh mục sản phẩm không được để trống")
        UUID categoryId,

        Boolean active
) {
}
