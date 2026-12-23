package com.giaohang.modules.product.dto.response;

import com.giaohang.modules.product.entity.ProductVariant;

import java.math.BigDecimal;
import java.util.Map;
import java.util.UUID;

public record ProductVariantResponse(
        UUID id,
        String sku,
        String name,
        Map<String, String> attributes,
        BigDecimal price,
        BigDecimal compareAtPrice,
        int stockQuantity,
        int reservedQuantity,
        int availableStock,
        int weightGrams,
        BigDecimal lengthCm,
        BigDecimal widthCm,
        BigDecimal heightCm,
        boolean active
) {

    public static ProductVariantResponse from(ProductVariant variant) {
        return new ProductVariantResponse(
                variant.getId(),
                variant.getSku(),
                variant.getName(),
                variant.getAttributes(),
                variant.getPrice(),
                variant.getCompareAtPrice(),
                variant.getStockQuantity(),
                variant.getReservedQuantity(),
                variant.getAvailableStock(),
                variant.getWeightGrams(),
                variant.getLengthCm(),
                variant.getWidthCm(),
                variant.getHeightCm(),
                variant.isActive()
        );
    }
}
