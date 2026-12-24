package com.giaohang.modules.shipping.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.ghtk")
public record GhtkProperties(
        String baseUrl,
        String token,
        String clientSource,
        String pickProvince,
        String pickDistrict,
        String pickWard,
        String pickAddress,
        String defaultTransport
) {
    public String resolvedBaseUrl() {
        return (baseUrl != null && !baseUrl.isBlank())
                ? baseUrl.trim().replaceAll("/+$", "")
                : "https://services.giaohangtietkiem.vn";
    }

    public String resolvedDefaultTransport() {
        return (defaultTransport != null && !defaultTransport.isBlank())
                ? defaultTransport.trim().toLowerCase()
                : "road";
    }
}
