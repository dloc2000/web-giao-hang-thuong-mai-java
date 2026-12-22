package com.giaohang.modules.product.dto.response;

public record ProductSummaryResponse(
        long totalProducts,
        long activeProducts,
        long draftProducts,
        long lowStockVariants,
        long totalStockQuantity
) {
}
