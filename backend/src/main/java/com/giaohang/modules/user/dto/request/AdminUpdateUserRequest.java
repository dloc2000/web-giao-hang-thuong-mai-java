package com.giaohang.modules.user.dto.request;

import com.giaohang.modules.user.entity.Role;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record AdminUpdateUserRequest(
        @NotBlank(message = "Họ tên không được để trống")
        @Size(max = 100, message = "Họ tên tối đa 100 ký tự")
        String fullName,

        @Size(max = 20, message = "Số điện thoại tối đa 20 ký tự")
        String phone,

        @NotNull(message = "Vai trò không được để trống")
        Role role,

        @Pattern(regexp = "^$|^.{8,}$", message = "Mật khẩu mới phải có ít nhất 8 ký tự")
        String password
) {}
