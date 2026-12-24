package com.giaohang.modules.product.dto.request;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.Map;
import java.util.UUID;

public record ProductVariantRequest(
        UUID id,

        @NotBlank(message = "Mã SKU không được để trống")
        @Size(max = 80, message = "Mã SKU tối đa 80 ký tự")
        String sku,

        @NotBlank(message = "Tên biến thể không được để trống")
        @Size(max = 150, message = "Tên biến thể tối đa 150 ký tự")
        String name,

        Map<String, String> attributes,

        @NotNull(message = "Giá bán không được để trống")
        @DecimalMin(value = "0.0", message = "Giá bán phải lớn hơn hoặc bằng 0")
        BigDecimal price,

        @DecimalMin(value = "0.0", message = "Giá gốc phải lớn hơn hoặc bằng 0")
        BigDecimal compareAtPrice,

        @NotNull(message = "Số lượng tồn kho không được để trống")
        @Min(value = 0, message = "Tồn kho không được âm")
        Integer stockQuantity,

        @Min(value = 1, message = "Trọng lượng phải lớn hơn 0 (gram)")
        Integer weightGrams,

        @DecimalMin(value = "0.0", message = "Chiều dài không được âm")
        BigDecimal lengthCm,

        @DecimalMin(value = "0.0", message = "Chiều rộng không được âm")
        BigDecimal widthCm,

        @DecimalMin(value = "0.0", message = "Chiều cao không được âm")
        BigDecimal heightCm,

        Boolean active
) {
}
