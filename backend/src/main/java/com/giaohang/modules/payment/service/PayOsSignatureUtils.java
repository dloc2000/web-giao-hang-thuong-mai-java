package com.giaohang.modules.payment.service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;

public final class PayOsSignatureUtils {

    private static final String HMAC_SHA256 = "HmacSHA256";

    private PayOsSignatureUtils() {
    }

    public static String signPaymentRequest(
            long amount,
            String cancelUrl,
            String description,
            long orderCode,
            String returnUrl,
            String checksumKey
    ) {
        String data = "amount=" + amount
                + "&cancelUrl=" + cancelUrl
                + "&description=" + description
                + "&orderCode=" + orderCode
                + "&returnUrl=" + returnUrl;
        return hmacSha256Hex(data, checksumKey);
    }

    public static boolean verifyWebhookSignature(
            Map<String, Object> data,
            String receivedSignature,
            String checksumKey
    ) {
        if (data == null || receivedSignature == null || receivedSignature.isBlank()
                || checksumKey == null || checksumKey.isBlank()) {
            return false;
        }
        TreeMap<String, Object> sorted = new TreeMap<>(data);
        String query = sorted.entrySet().stream()
                .map(entry -> entry.getKey() + "=" + normalizeValue(entry.getValue()))
                .collect(Collectors.joining("&"));
        String expected = hmacSha256Hex(query, checksumKey);
        return MessageDigest.isEqual(
                expected.toLowerCase().getBytes(StandardCharsets.UTF_8),
                receivedSignature.trim().toLowerCase().getBytes(StandardCharsets.UTF_8)
        );
    }

    private static String normalizeValue(Object value) {
        if (value == null) {
            return "";
        }
        String str = String.valueOf(value);
        if ("null".equalsIgnoreCase(str) || "undefined".equalsIgnoreCase(str)) {
            return "";
        }
        return str;
    }

    public static String hmacSha256Hex(String data, String secret) {
        try {
            Mac mac = Mac.getInstance(HMAC_SHA256);
            SecretKeySpec keySpec = new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), HMAC_SHA256);
            mac.init(keySpec);
            byte[] raw = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder(raw.length * 2);
            for (byte b : raw) {
                hex.append(String.format("%02x", b));
            }
            return hex.toString();
        } catch (Exception ex) {
            throw new IllegalStateException("Không thể tạo chữ ký HMAC-SHA256 cho payOS", ex);
        }
    }
}
