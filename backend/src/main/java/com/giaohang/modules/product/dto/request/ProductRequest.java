package com.giaohang.modules.product.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;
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

        Boolean active,

        @Size(max = 100, message = "Thương hiệu tối đa 100 ký tự")
        String brand,

        @Size(max = 500, message = "Mô tả ngắn tối đa 500 ký tự")
        String shortDescription,

        @Min(value = 1, message = "Trọng lượng phải lớn hơn 0 (gram)")
        Integer weightGrams,

        @Valid
        List<ProductVariantRequest> variants,

        @Valid
        List<ProductImageRequest> images
) {
    public ProductRequest(
            String name,
            String slug,
            String sku,
            String description,
            BigDecimal price,
            Integer stockQuantity,
            String imageUrl,
            UUID categoryId,
            Boolean active
    ) {
        this(name, slug, sku, description, price, stockQuantity, imageUrl, categoryId, active,
                null, null, null, null, null);
    }
}
