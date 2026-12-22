package com.giaohang.modules.product.dto.request;

import com.giaohang.modules.product.entity.ProductStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;
import java.util.UUID;

public record ProductRequest(
        @NotNull(message = "Danh mục sản phẩm là bắt buộc")
        UUID categoryId,

        @NotBlank(message = "Tên sản phẩm không được để trống")
        @Size(max = 255, message = "Tên sản phẩm tối đa 255 ký tự")
        String name,

        @Size(max = 255, message = "Slug tối đa 255 ký tự")
        String slug,

        String shortDescription,
        String description,

        @Size(max = 100, message = "Tên thương hiệu tối đa 100 ký tự")
        String brand,

        ProductStatus status,

        @NotEmpty(message = "Sản phẩm phải có ít nhất 1 biến thể (SKU)")
        @Valid
        List<ProductVariantRequest> variants,

        @Valid
        List<ProductImageRequest> images
) {
}
