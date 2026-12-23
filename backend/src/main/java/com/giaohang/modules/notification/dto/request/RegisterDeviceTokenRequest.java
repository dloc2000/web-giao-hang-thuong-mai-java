package com.giaohang.modules.notification.dto.request;

import com.giaohang.modules.notification.entity.DevicePlatform;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RegisterDeviceTokenRequest(
        @NotBlank(message = "FCM token không được để trống")
        String fcmToken,

        DevicePlatform platform,

        @Size(max = 150, message = "Tên thiết bị tối đa 150 ký tự")
        String deviceName
) {
}
