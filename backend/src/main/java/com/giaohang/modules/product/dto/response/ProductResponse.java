package com.giaohang.modules.product.dto.response;

import com.giaohang.modules.product.entity.Product;
import com.giaohang.modules.product.entity.ProductImage;
import com.giaohang.modules.product.entity.ProductStatus;
import com.giaohang.modules.product.entity.ProductVariant;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record ProductResponse(
        UUID id,
        UUID categoryId,
        String categoryName,
        String name,
        String slug,
        String shortDescription,
        String description,
        String brand,
        ProductStatus status,
        BigDecimal ratingAvg,
        int ratingCount,
        int soldCount,
        BigDecimal minPrice,
        BigDecimal maxPrice,
        int totalStock,
        int totalAvailableStock,
        String thumbnailUrl,
        List<ProductVariantResponse> variants,
        List<ProductImageResponse> images,
        Instant createdAt,
        Instant updatedAt
) {

    public static ProductResponse from(Product product) {
        List<ProductVariant> variantEntities = product.getVariants();
        List<ProductImage> imageEntities = product.getImages();

        BigDecimal minPrice = variantEntities.stream()
                .map(ProductVariant::getPrice)
                .min(BigDecimal::compareTo)
                .orElse(BigDecimal.ZERO);

        BigDecimal maxPrice = variantEntities.stream()
                .map(ProductVariant::getPrice)
                .max(BigDecimal::compareTo)
                .orElse(BigDecimal.ZERO);

        int totalStock = variantEntities.stream()
                .mapToInt(ProductVariant::getStockQuantity)
                .sum();

        int totalAvailable = variantEntities.stream()
                .mapToInt(ProductVariant::getAvailableStock)
                .sum();

        String thumbnail = imageEntities.stream()
                .filter(ProductImage::isPrimary)
                .map(ProductImage::getImageUrl)
                .findFirst()
                .orElseGet(() -> imageEntities.stream()
                        .map(ProductImage::getImageUrl)
                        .findFirst()
                        .orElse(null));

        return new ProductResponse(
                product.getId(),
                product.getCategory().getId(),
                product.getCategory().getName(),
                product.getName(),
                product.getSlug(),
                product.getShortDescription(),
                product.getDescription(),
                product.getBrand(),
                product.getStatus(),
                product.getRatingAvg(),
                product.getRatingCount(),
                product.getSoldCount(),
                minPrice,
                maxPrice,
                totalStock,
                totalAvailable,
                thumbnail,
                variantEntities.stream().map(ProductVariantResponse::from).toList(),
                imageEntities.stream().map(ProductImageResponse::from).toList(),
                product.getCreatedAt(),
                product.getUpdatedAt()
        );
    }
}
