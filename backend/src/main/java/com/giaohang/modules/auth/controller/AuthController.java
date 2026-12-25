package com.giaohang.modules.auth.controller;

import com.giaohang.common.dto.ApiResponse;
import com.giaohang.modules.auth.dto.request.LoginRequest;
import com.giaohang.modules.auth.dto.request.RegisterRequest;
import com.giaohang.modules.auth.service.IssuedAuthSession;
import com.giaohang.modules.user.dto.response.UserResponse;
import com.giaohang.security.SessionAuthenticationFilter;
import com.giaohang.modules.auth.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.beans.factory.annotation.Value;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;
    @Value("${app.session.expiration-ms:604800000}")
    private long expirationMs;
    @Value("${app.session.cookie-secure:false}")
    private boolean secureCookie;
    @Value("${app.session.cookie-same-site:Lax}")
    private String sameSite;
    @Value("${app.session.cookie-domain:}")
    private String cookieDomain;

    @PostMapping("/register")
    public ResponseEntity<ApiResponse<UserResponse>> register(@Valid @RequestBody RegisterRequest request, HttpServletResponse response) {
        IssuedAuthSession issued = authService.register(request);
        writeCookies(response, issued);
        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Đăng ký thành công", issued.user()));
    }

    @PostMapping("/login")
    public ApiResponse<UserResponse> login(@Valid @RequestBody LoginRequest request, HttpServletResponse response) {
        IssuedAuthSession issued = authService.login(request);
        writeCookies(response, issued);
        return ApiResponse.ok("Đăng nhập thành công", issued.user());
    }

    @PostMapping("/refresh")
    public ApiResponse<UserResponse> refresh(HttpServletRequest request, HttpServletResponse response) {
        IssuedAuthSession issued = authService.refresh(SessionAuthenticationFilter.cookie(request, SessionAuthenticationFilter.SESSION_COOKIE));
        writeCookies(response, issued);
        return ApiResponse.ok("Phiên đăng nhập đã được làm mới", issued.user());
    }

    @org.springframework.web.bind.annotation.PostMapping("/logout")
    public ApiResponse<Void> logout(HttpServletRequest request, HttpServletResponse response) {
        authService.logout(SessionAuthenticationFilter.cookie(request, SessionAuthenticationFilter.SESSION_COOKIE));
        clearCookies(response);
        return ApiResponse.ok("Đăng xuất thành công", null);
    }

    private void writeCookies(HttpServletResponse response, IssuedAuthSession issued) {
        response.addHeader(HttpHeaders.SET_COOKIE, buildCookie(SessionAuthenticationFilter.SESSION_COOKIE,
                issued.sessionId(), true, expirationMs / 1000));
        response.addHeader(HttpHeaders.SET_COOKIE, buildCookie(SessionAuthenticationFilter.CSRF_COOKIE,
                issued.csrfToken(), false, expirationMs / 1000));
    }

    private void clearCookies(HttpServletResponse response) {
        response.addHeader(HttpHeaders.SET_COOKIE, buildCookie(SessionAuthenticationFilter.SESSION_COOKIE, "", true, 0));
        response.addHeader(HttpHeaders.SET_COOKIE, buildCookie(SessionAuthenticationFilter.CSRF_COOKIE, "", false, 0));
    }

    private String buildCookie(String name, String value, boolean httpOnly, long maxAgeSeconds) {
        ResponseCookie.ResponseCookieBuilder builder = ResponseCookie.from(name, value)
                .httpOnly(httpOnly).secure(secureCookie).sameSite(sameSite).path("/").maxAge(maxAgeSeconds);
        if (cookieDomain != null && !cookieDomain.isBlank()) builder.domain(cookieDomain.trim());
        return builder.build().toString();
    }

}
