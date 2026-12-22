package com.giaohang.modules.product.dto.response;

import com.giaohang.modules.product.entity.Category;

import java.time.Instant;
import java.util.UUID;

public record CategoryResponse(
        UUID id,
        UUID parentId,
        String parentName,
        String name,
        String slug,
        String description,
        String imageUrl,
        int sortOrder,
        boolean active,
        Instant createdAt,
        Instant updatedAt
) {

    public static CategoryResponse from(Category category) {
        Category parent = category.getParent();
        return new CategoryResponse(
                category.getId(),
                parent != null ? parent.getId() : null,
                parent != null ? parent.getName() : null,
                category.getName(),
                category.getSlug(),
                category.getDescription(),
                category.getImageUrl(),
                category.getSortOrder(),
                category.isActive(),
                category.getCreatedAt(),
                category.getUpdatedAt()
        );
    }
}
