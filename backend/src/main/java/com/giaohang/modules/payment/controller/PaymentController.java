package com.giaohang.modules.payment.controller;

import com.giaohang.common.dto.ApiResponse;
import com.giaohang.modules.payment.dto.request.CancelPaymentRequest;
import com.giaohang.modules.payment.dto.request.CreatePayOsPaymentRequest;
import com.giaohang.modules.payment.dto.response.PaymentResponse;
import com.giaohang.modules.payment.service.PayOsService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/payments")
@RequiredArgsConstructor
public class PaymentController {

    private final PayOsService payOsService;

    @PostMapping("/payos/create")
    public ApiResponse<PaymentResponse> createPayOsPayment(
            @Valid @RequestBody CreatePayOsPaymentRequest request,
            Authentication authentication
    ) {
        return ApiResponse.ok(
                "Tạo mã thanh toán VietQR thành công",
                payOsService.createPaymentForOrder(request.orderId(), authentication.getName())
        );
    }

    @GetMapping("/orders/{orderId}")
    public ApiResponse<PaymentResponse> getOrderPayment(
            @PathVariable UUID orderId,
            Authentication authentication
    ) {
        return ApiResponse.ok(payOsService.getAndSyncOrderPayment(orderId, authentication.getName()));
    }

    @PostMapping("/orders/{orderId}/cancel")
    public ApiResponse<PaymentResponse> cancelOrderPayment(
            @PathVariable UUID orderId,
            @Valid @RequestBody(required = false) CancelPaymentRequest request,
            Authentication authentication
    ) {
        String reason = request != null ? request.reason() : null;
        return ApiResponse.ok(
                "Đã hủy yêu cầu thanh toán",
                payOsService.cancelOrderPayment(orderId, authentication.getName(), reason)
        );
    }

    @PostMapping("/payos/webhook")
    public Map<String, Object> handlePayOsWebhook(@RequestBody Map<String, Object> payload) {
        return payOsService.handleWebhook(payload);
    }
}
