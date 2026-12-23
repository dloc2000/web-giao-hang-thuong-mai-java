package com.giaohang.modules.product.dto.response;

import com.giaohang.modules.product.entity.Product;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record ProductResponse(
        UUID id,
        String name,
        String slug,
        String sku,
        String brand,
        String shortDescription,
        String description,
        BigDecimal price,
        Integer stockQuantity,
        Integer weightGrams,
        String imageUrl,
        boolean active,
        UUID categoryId,
        String categoryName,
        List<ProductVariantResponse> variants,
        List<ProductImageResponse> images,
        Instant createdAt,
        Instant updatedAt
) {

    public static ProductResponse from(Product product) {
        List<ProductVariantResponse> variantResponses = product.getVariants() == null
                ? List.of()
                : product.getVariants().stream().map(ProductVariantResponse::from).toList();
        List<ProductImageResponse> imageResponses = product.getImages() == null
                ? List.of()
                : product.getImages().stream().map(ProductImageResponse::from).toList();

        return new ProductResponse(
                product.getId(),
                product.getName(),
                product.getSlug(),
                product.getSku(),
                product.getBrand(),
                product.getShortDescription(),
                product.getDescription(),
                product.getPrice(),
                product.getStockQuantity(),
                product.getWeightGrams(),
                product.getImageUrl(),
                product.isActive(),
                product.getCategory().getId(),
                product.getCategory().getName(),
                variantResponses,
                imageResponses,
                product.getCreatedAt(),
                product.getUpdatedAt()
        );
    }
}
