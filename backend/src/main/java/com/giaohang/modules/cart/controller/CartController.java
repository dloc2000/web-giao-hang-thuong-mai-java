package com.giaohang.modules.cart.controller;

import com.giaohang.common.dto.ApiResponse;
import com.giaohang.modules.cart.dto.request.AddCartItemRequest;
import com.giaohang.modules.cart.dto.request.UpdateCartItemRequest;
import com.giaohang.modules.cart.dto.response.CartResponse;
import com.giaohang.modules.cart.service.CartService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/cart")
@RequiredArgsConstructor
public class CartController {

    private final CartService cartService;

    @GetMapping
    public ApiResponse<CartResponse> getCart(Authentication authentication) {
        return ApiResponse.ok(cartService.getCart(authentication.getName()));
    }

    @PostMapping("/items")
    public ResponseEntity<ApiResponse<CartResponse>> addItem(
            Authentication authentication,
            @Valid @RequestBody AddCartItemRequest request
    ) {
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Đã thêm sản phẩm vào giỏ hàng", cartService.addItem(authentication.getName(), request)));
    }

    @PatchMapping("/items/{itemId}")
    public ApiResponse<CartResponse> updateItemQuantity(
            Authentication authentication,
            @PathVariable UUID itemId,
            @Valid @RequestBody UpdateCartItemRequest request
    ) {
        return ApiResponse.ok(
                "Đã cập nhật số lượng sản phẩm",
                cartService.updateItemQuantity(authentication.getName(), itemId, request)
        );
    }

    @DeleteMapping("/items/{itemId}")
    public ApiResponse<CartResponse> removeItem(
            Authentication authentication,
            @PathVariable UUID itemId
    ) {
        return ApiResponse.ok("Đã xóa sản phẩm khỏi giỏ hàng", cartService.removeItem(authentication.getName(), itemId));
    }

    @DeleteMapping
    public ApiResponse<CartResponse> clearCart(Authentication authentication) {
        return ApiResponse.ok("Đã xóa toàn bộ giỏ hàng", cartService.clearCart(authentication.getName()));
    }
}
