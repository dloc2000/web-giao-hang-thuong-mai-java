package com.giaohang.modules.product.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.UUID;

public record ProductImageRequest(
        UUID id,

        @NotBlank(message = "URL hình ảnh không được để trống")
        String imageUrl,

        @Size(max = 255, message = "Mô tả ảnh tối đa 255 ký tự")
        String altText,

        Boolean primary,
        Integer sortOrder
) {
}
