package com.giaohang.modules.notification.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.notification")
public record NotificationProperties(
        boolean mailEnabled,
        String mailFrom,
        String adminEmail,
        String frontendUrl
) {
    public String resolvedMailFrom() {
        return (mailFrom != null && !mailFrom.isBlank()) ? mailFrom.trim() : "no-reply@giaohang.vn";
    }

    public String resolvedAdminEmail() {
        return (adminEmail != null && !adminEmail.isBlank()) ? adminEmail.trim() : "admin@giaohang.vn";
    }

    public String resolvedFrontendUrl() {
        return (frontendUrl != null && !frontendUrl.isBlank())
                ? frontendUrl.trim().replaceAll("/+$", "")
                : "http://localhost:3000";
    }
}
