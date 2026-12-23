package com.giaohang.modules.notification.dto.request;

public record UpdateNotificationPreferenceRequest(
        Boolean pushEnabled,
        Boolean emailEnabled,
        Boolean inAppEnabled,
        Boolean orderUpdatesEnabled,
        Boolean paymentUpdatesEnabled,
        Boolean promotionEnabled
) {
}
