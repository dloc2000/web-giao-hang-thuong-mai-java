package com.giaohang.modules.product.dto.response;

import com.giaohang.modules.product.entity.ProductImage;

import java.util.UUID;

public record ProductImageResponse(
        UUID id,
        UUID variantId,
        String imageUrl,
        String altText,
        boolean primary,
        int sortOrder
) {

    public static ProductImageResponse from(ProductImage image) {
        return new ProductImageResponse(
                image.getId(),
                image.getVariant() != null ? image.getVariant().getId() : null,
                image.getImageUrl(),
                image.getAltText(),
                image.isPrimary(),
                image.getSortOrder()
        );
    }
}
