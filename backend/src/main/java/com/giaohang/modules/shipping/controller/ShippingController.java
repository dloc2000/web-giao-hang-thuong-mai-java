package com.giaohang.modules.shipping.controller;

import com.giaohang.common.dto.ApiResponse;
import com.giaohang.modules.shipping.dto.request.ShippingFeeRequest;
import com.giaohang.modules.shipping.dto.response.ShippingFeeResponse;
import com.giaohang.modules.shipping.service.GhtkShippingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/shipping")
@RequiredArgsConstructor
public class ShippingController {

    private final GhtkShippingService ghtkShippingService;

    @PostMapping("/fee")
    public ApiResponse<ShippingFeeResponse> calculateFee(@Valid @RequestBody ShippingFeeRequest request) {
        return ApiResponse.ok(ghtkShippingService.calculateFee(request));
    }

    @PostMapping("/fee/cart")
    public ApiResponse<ShippingFeeResponse> calculateCartFee(
            @Valid @RequestBody ShippingFeeRequest request,
            Authentication authentication
    ) {
        return ApiResponse.ok(ghtkShippingService.calculateCartFee(authentication.getName(), request));
    }
}
