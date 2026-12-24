package com.giaohang.modules.payment.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.payos")
public record PayOsProperties(
        String baseUrl,
        String clientId,
        String apiKey,
        String checksumKey,
        String returnUrl,
        String cancelUrl,
        Integer linkExpirationMinutes
) {
    public String resolvedBaseUrl() {
        return (baseUrl != null && !baseUrl.isBlank())
                ? baseUrl.trim().replaceAll("/+$", "")
                : "https://api-merchant.payos.vn";
    }

    public int resolvedExpirationMinutes() {
        return (linkExpirationMinutes != null && linkExpirationMinutes > 0)
                ? linkExpirationMinutes
                : 15;
    }
}
