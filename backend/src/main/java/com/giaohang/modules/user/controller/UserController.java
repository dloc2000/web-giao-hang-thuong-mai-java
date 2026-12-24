package com.giaohang.modules.user.controller;

import com.giaohang.common.dto.ApiResponse;
import com.giaohang.common.dto.PageResponse;
import com.giaohang.modules.user.dto.request.AdminUpdateUserRequest;
import com.giaohang.modules.user.dto.request.AdminCreateUserRequest;
import com.giaohang.modules.user.dto.request.UpdateProfileRequest;
import com.giaohang.modules.user.dto.request.UpdateUserStatusRequest;
import com.giaohang.modules.user.dto.request.DeliveryAddressRequest;
import com.giaohang.modules.user.dto.response.DeliveryAddressResponse;
import com.giaohang.modules.user.dto.response.UserResponse;
import com.giaohang.modules.user.dto.response.UserSummaryResponse;
import com.giaohang.modules.user.entity.Role;
import com.giaohang.modules.user.service.UserService;
import com.giaohang.modules.user.service.DeliveryAddressService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;
    private final DeliveryAddressService deliveryAddressService;

    @GetMapping("/me/addresses")
    public ApiResponse<java.util.List<DeliveryAddressResponse>> getMyAddresses(Authentication authentication) {
        return ApiResponse.ok(deliveryAddressService.list(authentication.getName()));
    }

    @PostMapping("/me/addresses")
    public ApiResponse<DeliveryAddressResponse> createMyAddress(
            Authentication authentication, @Valid @RequestBody DeliveryAddressRequest request) {
        return ApiResponse.ok("Đã thêm địa chỉ giao hàng", deliveryAddressService.create(authentication.getName(), request));
    }

    @PutMapping("/me/addresses/{id}")
    public ApiResponse<DeliveryAddressResponse> updateMyAddress(
            Authentication authentication, @PathVariable UUID id,
            @Valid @RequestBody DeliveryAddressRequest request) {
        return ApiResponse.ok("Đã cập nhật địa chỉ giao hàng", deliveryAddressService.update(authentication.getName(), id, request));
    }

    @PatchMapping("/me/addresses/{id}/default")
    public ApiResponse<DeliveryAddressResponse> setDefaultAddress(Authentication authentication, @PathVariable UUID id) {
        return ApiResponse.ok("Đã đặt địa chỉ giao hàng mặc định", deliveryAddressService.setDefault(authentication.getName(), id));
    }

    @DeleteMapping("/me/addresses/{id}")
    public ApiResponse<Void> deleteMyAddress(Authentication authentication, @PathVariable UUID id) {
        deliveryAddressService.delete(authentication.getName(), id);
        return ApiResponse.ok("Đã xóa địa chỉ giao hàng", null);
    }

    @GetMapping("/me")
    public ApiResponse<UserResponse> getCurrentUser(Authentication authentication) {
        return ApiResponse.ok(userService.getByEmail(authentication.getName()));
    }

    @PutMapping("/me")
    public ApiResponse<UserResponse> updateCurrentUser(Authentication authentication,
                                                       @Valid @RequestBody UpdateProfileRequest request) {
        return ApiResponse.ok("Cập nhật hồ sơ thành công", userService.updateProfile(authentication.getName(), request));
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<PageResponse<UserResponse>> getUsers(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Role role,
            @RequestParam(required = false) Boolean active,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ApiResponse.ok(userService.getUsers(keyword, role, active, page, size));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<UserResponse> createUser(@Valid @RequestBody AdminCreateUserRequest request) {
        return ApiResponse.ok("Tạo người dùng thành công", userService.createUser(request));
    }

    @GetMapping("/summary")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<UserSummaryResponse> getSummary() {
        return ApiResponse.ok(userService.getSummary());
    }

    @PatchMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<UserResponse> updateUser(
            @PathVariable UUID id,
            @Valid @RequestBody AdminUpdateUserRequest request
    ) {
        return ApiResponse.ok("Cập nhật người dùng thành công", userService.updateUser(id, request));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<UserResponse> updateStatus(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateUserStatusRequest request,
            Authentication authentication
    ) {
        return ApiResponse.ok("Cập nhật trạng thái tài khoản thành công",
                userService.updateStatus(id, request.active(), authentication.getName()));
    }
}
