package com.giaohang.modules.cart.dto.response;

import com.giaohang.modules.cart.entity.Cart;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record CartResponse(
        UUID id,
        List<CartItemResponse> items,
        int totalItems,
        BigDecimal totalAmount,
        Instant updatedAt
) {

    public static CartResponse from(Cart cart) {
        List<CartItemResponse> itemResponses = cart.getItems().stream()
                .map(CartItemResponse::from)
                .toList();

        int totalItems = itemResponses.stream()
                .mapToInt(CartItemResponse::quantity)
                .sum();

        BigDecimal totalAmount = itemResponses.stream()
                .map(CartItemResponse::lineTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return new CartResponse(
                cart.getId(),
                itemResponses,
                totalItems,
                totalAmount,
                cart.getUpdatedAt()
        );
    }

    public static CartResponse empty() {
        return new CartResponse(null, List.of(), 0, BigDecimal.ZERO, null);
    }
}
