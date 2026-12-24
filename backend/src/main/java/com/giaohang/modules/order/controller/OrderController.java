package com.giaohang.modules.order.controller;

import com.giaohang.common.dto.ApiResponse;
import com.giaohang.common.dto.PageResponse;
import com.giaohang.modules.order.dto.request.CheckoutRequest;
import com.giaohang.modules.order.dto.request.UpdateOrderStatusRequest;
import com.giaohang.modules.order.dto.response.OrderResponse;
import com.giaohang.modules.order.service.OrderService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;
import com.giaohang.modules.order.dto.request.AssignShipperRequest;

@RestController
@RequestMapping("/api/v1/orders")
@RequiredArgsConstructor
public class OrderController {

    private final OrderService orderService;

    @PostMapping("/checkout")
    public ResponseEntity<ApiResponse<OrderResponse>> checkout(
            Authentication authentication,
            @Valid @RequestBody CheckoutRequest request
    ) {
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Đặt hàng thành công", orderService.checkout(authentication.getName(), request)));
    }

    @GetMapping("/me")
    public ApiResponse<PageResponse<OrderResponse>> getMyOrders(
            Authentication authentication,
            @PageableDefault(size = 10) Pageable pageable
    ) {
        return ApiResponse.ok(orderService.getMyOrders(authentication.getName(), pageable));
    }

    @GetMapping("/me/{orderId}")
    public ApiResponse<OrderResponse> getMyOrderById(
            Authentication authentication,
            @PathVariable UUID orderId
    ) {
        return ApiResponse.ok(orderService.getMyOrderById(authentication.getName(), orderId));
    }

    @PatchMapping("/{orderId}/status")
    @PreAuthorize("hasAnyRole('ADMIN', 'SHIPPER')")
    public ApiResponse<OrderResponse> updateOrderStatus(
            @PathVariable UUID orderId,
            @Valid @RequestBody UpdateOrderStatusRequest request,
            Authentication authentication
    ) {
        return ApiResponse.ok(
                "Cập nhật trạng thái đơn hàng thành công",
                orderService.updateOrderStatus(authentication.getName(), orderId, request.status())
        );
    }

    @GetMapping("/admin")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<PageResponse<OrderResponse>> getAdminOrders(@PageableDefault(size = 20) Pageable pageable) {
        return ApiResponse.ok(orderService.getAdminOrders(pageable));
    }

    @GetMapping("/shipper/me")
    @PreAuthorize("hasRole('SHIPPER')")
    public ApiResponse<PageResponse<OrderResponse>> getShipperOrders(Authentication authentication, @PageableDefault(size = 20) Pageable pageable) {
        return ApiResponse.ok(orderService.getShipperOrders(authentication.getName(), pageable));
    }

    @PatchMapping("/{orderId}/shipper")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<OrderResponse> assignShipper(@PathVariable UUID orderId, @Valid @RequestBody AssignShipperRequest request) {
        return ApiResponse.ok("Đã gán shipper cho đơn hàng", orderService.assignShipper(orderId, request.shipperId()));
    }
}
