package com.giaohang.modules.otp.dto.request;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record ResetPasswordRequest(
        @NotBlank(message = "Email không được để trống") @Email @Size(max = 150) String email,
        @NotBlank(message = "Mã OTP không được để trống") @Pattern(regexp = "\\d{6}") String code,
        @NotBlank(message = "Mật khẩu không được để trống") @Size(min = 8, max = 100) String newPassword
) {}
