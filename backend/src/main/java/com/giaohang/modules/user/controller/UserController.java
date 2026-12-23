package com.giaohang.modules.user.controller;

import com.giaohang.common.dto.ApiResponse;
import com.giaohang.modules.user.dto.response.UserResponse;
import com.giaohang.modules.user.dto.request.UpdateProfileRequest;
import jakarta.validation.Valid;
import com.giaohang.modules.user.service.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @GetMapping("/me")
    public ApiResponse<UserResponse> getCurrentUser(Authentication authentication) {
        return ApiResponse.ok(userService.getByEmail(authentication.getName()));
    }

    @PutMapping("/me")
    public ApiResponse<UserResponse> updateCurrentUser(Authentication authentication,
                                                       @Valid @RequestBody UpdateProfileRequest request) {
        return ApiResponse.ok("Cập nhật hồ sơ thành công", userService.updateProfile(authentication.getName(), request));
    }
}
