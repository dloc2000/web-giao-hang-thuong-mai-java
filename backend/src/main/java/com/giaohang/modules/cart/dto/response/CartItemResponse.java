package com.giaohang.modules.cart.dto.response;

import com.giaohang.modules.cart.entity.CartItem;
import com.giaohang.modules.product.entity.Product;

import java.math.BigDecimal;
import java.util.UUID;

public record CartItemResponse(
        UUID id,
        UUID productId,
        String productName,
        String productSku,
        String imageUrl,
        BigDecimal unitPrice,
        Integer quantity,
        BigDecimal lineTotal,
        Integer availableStock,
        boolean productActive
) {

    public static CartItemResponse from(CartItem item) {
        Product product = item.getProduct();
        BigDecimal unitPrice = product.getPrice();
        BigDecimal lineTotal = unitPrice.multiply(BigDecimal.valueOf(item.getQuantity()));
        return new CartItemResponse(
                item.getId(),
                product.getId(),
                product.getName(),
                product.getSku(),
                product.getImageUrl(),
                unitPrice,
                item.getQuantity(),
                lineTotal,
                product.getStockQuantity(),
                product.isActive()
        );
    }
}
