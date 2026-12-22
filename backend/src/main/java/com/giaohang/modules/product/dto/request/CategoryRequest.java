package com.giaohang.modules.product.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.UUID;

public record CategoryRequest(
        UUID parentId,

        @NotBlank(message = "Tên danh mục không được để trống")
        @Size(max = 120, message = "Tên danh mục tối đa 120 ký tự")
        String name,

        @Size(max = 150, message = "Slug tối đa 150 ký tự")
        String slug,

        String description,
        String imageUrl,
        Integer sortOrder,
        Boolean active
) {
}
