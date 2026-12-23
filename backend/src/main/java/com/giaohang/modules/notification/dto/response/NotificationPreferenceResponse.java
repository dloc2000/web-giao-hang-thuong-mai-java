package com.giaohang.modules.notification.dto.response;

import com.giaohang.modules.notification.entity.NotificationPreference;

public record NotificationPreferenceResponse(
        boolean pushEnabled,
        boolean emailEnabled,
        boolean inAppEnabled,
        boolean orderUpdatesEnabled,
        boolean paymentUpdatesEnabled,
        boolean promotionEnabled
) {

    public static NotificationPreferenceResponse from(NotificationPreference pref) {
        return new NotificationPreferenceResponse(
                pref.isPushEnabled(),
                pref.isEmailEnabled(),
                pref.isInAppEnabled(),
                pref.isOrderUpdatesEnabled(),
                pref.isPaymentUpdatesEnabled(),
                pref.isPromotionEnabled()
        );
    }
}
