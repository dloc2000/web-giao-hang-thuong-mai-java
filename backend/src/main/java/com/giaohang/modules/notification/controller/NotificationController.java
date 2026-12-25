package com.giaohang.modules.notification.controller;

import com.giaohang.common.dto.ApiResponse;
import com.giaohang.common.dto.PageResponse;
import com.giaohang.modules.notification.dto.request.InternalBroadcastRequest;
import com.giaohang.modules.notification.dto.request.RegisterDeviceTokenRequest;
import com.giaohang.modules.notification.dto.request.UpdateNotificationPreferenceRequest;
import com.giaohang.modules.notification.dto.response.NotificationPreferenceResponse;
import com.giaohang.modules.notification.dto.response.NotificationResponse;
import com.giaohang.modules.notification.service.NotificationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationService notificationService;

    @GetMapping
    public ApiResponse<PageResponse<NotificationResponse>> getMyNotifications(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "15") int size,
            Authentication authentication
    ) {
        return ApiResponse.ok(notificationService.getMyNotifications(authentication.getName(), page, size));
    }

    @GetMapping("/unread-count")
    public ApiResponse<Map<String, Long>> getUnreadCount(Authentication authentication) {
        return ApiResponse.ok(notificationService.getUnreadSummary(authentication.getName()));
    }

    @PatchMapping("/{id}/read")
    public ApiResponse<NotificationResponse> markAsRead(
            @PathVariable UUID id,
            Authentication authentication
    ) {
        return ApiResponse.ok(notificationService.markAsRead(authentication.getName(), id));
    }

    @PatchMapping("/read-all")
    public ApiResponse<Map<String, Integer>> markAllAsRead(Authentication authentication) {
        int updated = notificationService.markAllAsRead(authentication.getName());
        return ApiResponse.ok("Đã đánh dấu tất cả thông báo là đã đọc", Map.of("updated", updated));
    }

    @PatchMapping("/read-by-category")
    public ApiResponse<Map<String, Integer>> markCategoryAsRead(
            @RequestParam String category,
            Authentication authentication
    ) {
        int updated = notificationService.markCategoryAsRead(authentication.getName(), category);
        return ApiResponse.ok("Đã cập nhật trạng thái đọc theo danh mục", Map.of("updated", updated));
    }

    @GetMapping("/preferences")
    public ApiResponse<NotificationPreferenceResponse> getPreferences(Authentication authentication) {
        return ApiResponse.ok(notificationService.getPreferences(authentication.getName()));
    }

    @PutMapping("/preferences")
    public ApiResponse<NotificationPreferenceResponse> updatePreferences(
            @Valid @RequestBody UpdateNotificationPreferenceRequest request,
            Authentication authentication
    ) {
        return ApiResponse.ok(
                "Đã lưu cài đặt thông báo",
                notificationService.updatePreferences(authentication.getName(), request)
        );
    }

    @PostMapping("/devices")
    public ApiResponse<Void> registerDevice(
            @Valid @RequestBody RegisterDeviceTokenRequest request,
            Authentication authentication
    ) {
        notificationService.registerDeviceToken(authentication.getName(), request);
        return ApiResponse.ok("Đã đăng ký thiết bị nhận thông báo Firebase", null);
    }

    @DeleteMapping("/devices")
    public ApiResponse<Void> deactivateDevice(
            @RequestParam String fcmToken,
            Authentication authentication
    ) {
        notificationService.deactivateDeviceToken(authentication.getName(), fcmToken);
        return ApiResponse.ok("Đã hủy đăng ký thiết bị nhận thông báo", null);
    }

    @PostMapping("/internal/broadcast")
    @PreAuthorize("hasRole('ADMIN')")
    public ApiResponse<Map<String, Integer>> sendInternalBroadcast(
            @Valid @RequestBody InternalBroadcastRequest request
    ) {
        int count = notificationService.sendInternalBroadcast(request);
        return ApiResponse.ok("Đã gửi thông báo nội bộ tới " + count + " tài khoản", Map.of("sentCount", count));
    }
}
