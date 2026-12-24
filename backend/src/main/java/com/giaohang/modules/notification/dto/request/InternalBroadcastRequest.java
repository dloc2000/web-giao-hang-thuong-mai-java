package com.giaohang.modules.notification.dto.request;

import com.giaohang.modules.user.entity.Role;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record InternalBroadcastRequest(
        @NotNull(message = "Vai trò nhận thông báo là bắt buộc (ADMIN hoặc SHIPPER)")
        Role targetRole,

        @NotBlank(message = "Tiêu đề thông báo không được để trống")
        @Size(max = 200, message = "Tiêu đề tối đa 200 ký tự")
        String title,

        @NotBlank(message = "Nội dung thông báo không được để trống")
        String body,

        String linkUrl
) {
}
