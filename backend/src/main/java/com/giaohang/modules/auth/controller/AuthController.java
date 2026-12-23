package com.giaohang.modules.auth.controller;

import com.giaohang.common.dto.ApiResponse;
import com.giaohang.modules.auth.dto.request.LoginRequest;
import com.giaohang.modules.auth.dto.request.RefreshTokenRequest;
import com.giaohang.modules.auth.dto.request.RegisterRequest;
import com.giaohang.modules.otp.dto.request.ResetPasswordRequest;
import com.giaohang.modules.otp.dto.request.SendOtpRequest;
import com.giaohang.modules.auth.dto.response.AuthResponse;
import com.giaohang.modules.auth.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/register")
    public ResponseEntity<ApiResponse<AuthResponse>> register(@Valid @RequestBody RegisterRequest request) {
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Đăng ký thành công", authService.register(request)));
    }

    @PostMapping("/login")
    public ApiResponse<AuthResponse> login(@Valid @RequestBody LoginRequest request) {
        return ApiResponse.ok("Đăng nhập thành công", authService.login(request));
    }

    @PostMapping("/refresh")
    public ApiResponse<AuthResponse> refresh(@Valid @RequestBody RefreshTokenRequest request) {
        return ApiResponse.ok("Làm mới token thành công", authService.refresh(request));
    }

    @PostMapping("/forgot-password")
    public ApiResponse<Void> forgotPassword(@Valid @RequestBody SendOtpRequest request) {
        authService.requestPasswordReset(request.email());
        return ApiResponse.ok("Nếu email tồn tại, mã xác minh sẽ được gửi.", null);
    }

    @PostMapping("/reset-password")
    public ApiResponse<Void> resetPassword(@Valid @RequestBody ResetPasswordRequest request) {
        if (!authService.resetPassword(request.email(), request.code(), request.newPassword())) {
            throw new IllegalArgumentException("Mã OTP không hợp lệ hoặc đã hết hạn.");
        }
        return ApiResponse.ok("Đặt lại mật khẩu thành công.", null);
    }
}
