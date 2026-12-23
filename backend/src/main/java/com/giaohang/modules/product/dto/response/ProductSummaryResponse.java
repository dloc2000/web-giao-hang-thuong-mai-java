package com.giaohang.modules.product.dto.response;

public record ProductSummaryResponse(
        long totalProducts,
        long activeProducts,
        long inactiveProducts,
        long lowStockProducts,
        long totalStockQuantity
) {
}
