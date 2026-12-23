package com.giaohang.modules.payment.service;

import com.giaohang.common.exception.AppException;
import com.giaohang.common.exception.ErrorCode;
import com.giaohang.modules.notification.service.NotificationService;
import com.giaohang.modules.order.entity.Order;
import com.giaohang.modules.order.entity.OrderStatus;
import com.giaohang.modules.order.repository.OrderRepository;
import com.giaohang.modules.payment.config.PayOsProperties;
import com.giaohang.modules.payment.dto.response.PaymentResponse;
import com.giaohang.modules.payment.entity.Payment;
import com.giaohang.modules.payment.entity.PaymentMethod;
import com.giaohang.modules.payment.entity.PaymentStatus;
import com.giaohang.modules.payment.entity.PaymentWebhookLog;
import com.giaohang.modules.payment.repository.PaymentRepository;
import com.giaohang.modules.payment.repository.PaymentWebhookLogRepository;
import com.giaohang.modules.user.entity.User;
import com.giaohang.modules.user.repository.UserRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.math.RoundingMode;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;

@Slf4j
@Service
public class PayOsService {

    private final RestClient payOsRestClient;
    private final PayOsProperties properties;
    private final PaymentRepository paymentRepository;
    private final PaymentWebhookLogRepository webhookLogRepository;
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final NotificationService notificationService;

    public PayOsService(
            @Qualifier("payOsRestClient") RestClient payOsRestClient,
            PayOsProperties properties,
            PaymentRepository paymentRepository,
            PaymentWebhookLogRepository webhookLogRepository,
            OrderRepository orderRepository,
            UserRepository userRepository,
            NotificationService notificationService
    ) {
        this.payOsRestClient = payOsRestClient;
        this.properties = properties;
        this.paymentRepository = paymentRepository;
        this.webhookLogRepository = webhookLogRepository;
        this.orderRepository = orderRepository;
        this.userRepository = userRepository;
        this.notificationService = notificationService;
    }

    @Transactional
    public PaymentResponse createPaymentForOrder(UUID orderId, String userEmail) {
        ensureConfigured();
        Order order = findUserOrder(orderId, userEmail);

        if (order.getPaymentStatus() == PaymentStatus.PAID) {
            throw new AppException(ErrorCode.PAYMENT_ALREADY_PAID);
        }

        Optional<Payment> existingOpt = paymentRepository.findTopByOrderIdOrderByCreatedAtDesc(order.getId());
        if (existingOpt.isPresent()) {
            Payment existing = existingOpt.get();
            if (existing.getStatus() == PaymentStatus.PENDING
                    && existing.getQrCode() != null
                    && (existing.getExpiresAt() == null || existing.getExpiresAt().isAfter(Instant.now()))) {
                return PaymentResponse.from(existing);
            }
        }

        long amount = order.getTotalAmount().setScale(0, RoundingMode.HALF_UP).longValue();
        if (amount <= 0) {
            throw new AppException(ErrorCode.VALIDATION_ERROR, "Số tiền thanh toán phải lớn hơn 0");
        }

        long payosOrderCode = generatePayOsOrderCode();
        String description = buildBankDescription(order.getOrderCode());
        String returnUrl = properties.returnUrl() + "?orderId=" + order.getId() + "&status=PAID";
        String cancelUrl = properties.cancelUrl() + "?orderId=" + order.getId() + "&status=CANCELLED";
        Instant expiresAt = Instant.now().plus(properties.resolvedExpirationMinutes(), ChronoUnit.MINUTES);
        long expiredAtEpochSec = expiresAt.getEpochSecond();

        String signature = PayOsSignatureUtils.signPaymentRequest(
                amount, cancelUrl, description, payosOrderCode, returnUrl, properties.checksumKey()
        );

        Map<String, Object> body = new LinkedHashMap<>();
        body.put("orderCode", payosOrderCode);
        body.put("amount", amount);
        body.put("description", description);
        body.put("buyerName", order.getRecipientName());
        body.put("buyerPhone", order.getRecipientPhone());
        body.put("buyerAddress", order.getShippingAddress());
        body.put("items", order.getItems().stream().map(item -> Map.of(
                "name", item.getProductName(),
                "quantity", item.getQuantity(),
                "price", item.getUnitPrice().setScale(0, RoundingMode.HALF_UP).longValue()
        )).toList());
        body.put("cancelUrl", cancelUrl);
        body.put("returnUrl", returnUrl);
        body.put("expiredAt", expiredAtEpochSec);
        body.put("signature", signature);

        Map<String, Object> response = callPayOsPost("/v2/payment-requests", body);
        String code = asString(response.get("code"));
        if (!"00".equals(code)) {
            String desc = asString(response.get("desc"));
            log.error("payOS create payment failed: code={}, desc={}", code, desc);
            throw new AppException(ErrorCode.PAYMENT_GATEWAY_ERROR, "payOS lỗi (" + code + "): " + desc);
        }

        Map<String, Object> data = asMap(response.get("data"));
        if (data == null) {
            throw new AppException(ErrorCode.PAYMENT_GATEWAY_ERROR, "payOS không trả về dữ liệu thanh toán");
        }

        Payment payment = Payment.builder()
                .order(order)
                .provider(PaymentMethod.PAYOS)
                .payosOrderCode(payosOrderCode)
                .paymentLinkId(asString(data.get("paymentLinkId")))
                .amount(order.getTotalAmount())
                .currency(firstNonBlank(asString(data.get("currency")), "VND"))
                .status(PaymentStatus.PENDING)
                .description(firstNonBlank(asString(data.get("description")), description))
                .checkoutUrl(asString(data.get("checkoutUrl")))
                .qrCode(asString(data.get("qrCode")))
                .bin(asString(data.get("bin")))
                .accountNumber(asString(data.get("accountNumber")))
                .accountName(asString(data.get("accountName")))
                .expiresAt(expiresAt)
                .rawResponse(response.toString())
                .build();

        order.setPaymentMethod(PaymentMethod.PAYOS);
        order.setPaymentStatus(PaymentStatus.PENDING);
        orderRepository.save(order);

        return PaymentResponse.from(paymentRepository.save(payment));
    }

    @Transactional
    public PaymentResponse getAndSyncOrderPayment(UUID orderId, String userEmail) {
        Order order = findUserOrder(orderId, userEmail);
        Payment payment = paymentRepository.findTopByOrderIdOrderByCreatedAtDesc(order.getId())
                .orElseThrow(() -> new AppException(ErrorCode.PAYMENT_NOT_FOUND));

        if (payment.getProvider() == PaymentMethod.PAYOS
                && payment.getStatus() == PaymentStatus.PENDING
                && payment.getPayosOrderCode() != null
                && isConfigured()) {
            syncWithPayOs(payment);
        }

        return PaymentResponse.from(payment);
    }

    @Transactional
    public PaymentResponse cancelOrderPayment(UUID orderId, String userEmail, String reason) {
        Order order = findUserOrder(orderId, userEmail);
        Payment payment = paymentRepository.findTopByOrderIdOrderByCreatedAtDesc(order.getId())
                .orElseThrow(() -> new AppException(ErrorCode.PAYMENT_NOT_FOUND));

        if (payment.getStatus() == PaymentStatus.PAID) {
            throw new AppException(ErrorCode.PAYMENT_ALREADY_PAID);
        }

        if (payment.getProvider() == PaymentMethod.PAYOS && payment.getPayosOrderCode() != null && isConfigured()) {
            Map<String, Object> body = Map.of(
                    "cancellationReason",
                    (reason != null && !reason.isBlank()) ? reason.trim() : "Khách hàng hủy thanh toán"
            );
            try {
                callPayOsPost("/v2/payment-requests/" + payment.getPayosOrderCode() + "/cancel", body);
            } catch (Exception ex) {
                log.warn("payOS cancel API warning for orderCode={}: {}", payment.getPayosOrderCode(), ex.getMessage());
            }
        }

        payment.setStatus(PaymentStatus.CANCELLED);
        order.setPaymentStatus(PaymentStatus.CANCELLED);
        orderRepository.save(order);
        return PaymentResponse.from(paymentRepository.save(payment));
    }

    @Transactional
    public Map<String, Object> handleWebhook(Map<String, Object> payload) {
        Map<String, Object> data = asMap(payload.get("data"));
        String signature = asString(payload.get("signature"));
        Long payosOrderCode = asLong(data != null ? data.get("orderCode") : null);

        boolean valid = PayOsSignatureUtils.verifyWebhookSignature(data, signature, properties.checksumKey());

        PaymentWebhookLog logEntry = PaymentWebhookLog.builder()
                .provider("PAYOS")
                .payosOrderCode(payosOrderCode)
                .signature(signature)
                .signatureValid(valid)
                .payload(payload.toString())
                .processingStatus(valid ? "RECEIVED" : "FAILED")
                .errorMessage(valid ? null : "Invalid HMAC-SHA256 signature")
                .build();

        if (!valid) {
            webhookLogRepository.save(logEntry);
            throw new AppException(ErrorCode.INVALID_WEBHOOK_SIGNATURE);
        }

        if (payosOrderCode == null) {
            logEntry.setProcessingStatus("IGNORED");
            webhookLogRepository.save(logEntry);
            return Map.of("success", true, "message", "Webhook verified (no orderCode)");
        }

        Optional<Payment> paymentOpt = paymentRepository.findByPayosOrderCode(payosOrderCode);
        if (paymentOpt.isEmpty()) {
            // payOS gửi test webhook với orderCode mẫu (123) khi cấu hình webhook URL
            logEntry.setProcessingStatus("IGNORED");
            webhookLogRepository.save(logEntry);
            return Map.of("success", true, "message", "Webhook verified (orderCode not found)");
        }

        Payment payment = paymentOpt.get();
        logEntry.setPaymentId(payment.getId());

        String code = asString(payload.get("code"));
        Boolean successFlag = payload.get("success") instanceof Boolean b ? b : "00".equals(code);

        if (Boolean.TRUE.equals(successFlag) && "00".equals(code)) {
            markAsPaid(payment, asString(data.get("reference")));
            logEntry.setProcessingStatus("PROCESSED");
        } else {
            logEntry.setProcessingStatus("IGNORED");
        }

        webhookLogRepository.save(logEntry);
        return Map.of("success", true, "message", "Webhook processed");
    }

    private void syncWithPayOs(Payment payment) {
        try {
            Map<String, Object> response = payOsRestClient.get()
                    .uri(properties.resolvedBaseUrl() + "/v2/payment-requests/" + payment.getPayosOrderCode())
                    .header("x-client-id", properties.clientId().trim())
                    .header("x-api-key", properties.apiKey().trim())
                    .accept(MediaType.APPLICATION_JSON)
                    .retrieve()
                    .body(new ParameterizedTypeReference<>() {});

            if (response == null || !"00".equals(asString(response.get("code")))) {
                return;
            }
            Map<String, Object> data = asMap(response.get("data"));
            if (data == null) {
                return;
            }
            String remoteStatus = asString(data.get("status"));
            if ("PAID".equalsIgnoreCase(remoteStatus)) {
                String reference = extractFirstTransactionReference(data);
                markAsPaid(payment, reference);
            } else if ("CANCELLED".equalsIgnoreCase(remoteStatus)) {
                payment.setStatus(PaymentStatus.CANCELLED);
                payment.getOrder().setPaymentStatus(PaymentStatus.CANCELLED);
                orderRepository.save(payment.getOrder());
                paymentRepository.save(payment);
            } else if ("EXPIRED".equalsIgnoreCase(remoteStatus)) {
                payment.setStatus(PaymentStatus.EXPIRED);
                payment.getOrder().setPaymentStatus(PaymentStatus.EXPIRED);
                orderRepository.save(payment.getOrder());
                paymentRepository.save(payment);
            }
        } catch (Exception ex) {
            log.debug("Failed to sync payOS status for orderCode={}: {}", payment.getPayosOrderCode(), ex.getMessage());
        }
    }

    private void markAsPaid(Payment payment, String reference) {
        if (payment.getStatus() == PaymentStatus.PAID) {
            return;
        }
        payment.setStatus(PaymentStatus.PAID);
        payment.setPaidAt(Instant.now());
        if (reference != null && !reference.isBlank()) {
            payment.setProviderReference(reference);
        }

        Order order = payment.getOrder();
        order.setPaymentStatus(PaymentStatus.PAID);
        if (order.getStatus() == OrderStatus.PENDING) {
            order.setStatus(OrderStatus.PROCESSING);
        }
        orderRepository.save(order);
        paymentRepository.save(payment);
        if (notificationService != null) {
            notificationService.notifyPaymentSucceeded(order);
        }
    }

    private Map<String, Object> callPayOsPost(String path, Map<String, Object> body) {
        try {
            Map<String, Object> res = payOsRestClient.post()
                    .uri(properties.resolvedBaseUrl() + path)
                    .header("x-client-id", properties.clientId().trim())
                    .header("x-api-key", properties.apiKey().trim())
                    .contentType(MediaType.APPLICATION_JSON)
                    .accept(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(new ParameterizedTypeReference<>() {});
            if (res == null) {
                throw new AppException(ErrorCode.PAYMENT_GATEWAY_ERROR, "payOS không trả về dữ liệu");
            }
            return res;
        } catch (RestClientException ex) {
            log.error("payOS HTTP error on {}: {}", path, ex.getMessage(), ex);
            throw new AppException(ErrorCode.PAYMENT_GATEWAY_ERROR, "Lỗi kết nối payOS: " + ex.getMessage());
        }
    }

    private Order findUserOrder(UUID orderId, String userEmail) {
        User user = userRepository.findByEmail(userEmail.toLowerCase())
                .orElseThrow(() -> new AppException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy người dùng"));
        return orderRepository.findByIdAndUserId(orderId, user.getId())
                .orElseThrow(() -> new AppException(ErrorCode.ORDER_NOT_FOUND));
    }

    private boolean isConfigured() {
        return properties.clientId() != null && !properties.clientId().isBlank()
                && properties.apiKey() != null && !properties.apiKey().isBlank()
                && properties.checksumKey() != null && !properties.checksumKey().isBlank();
    }

    private void ensureConfigured() {
        if (!isConfigured()) {
            throw new AppException(ErrorCode.PAYMENT_GATEWAY_ERROR, "Chưa cấu hình đầy đủ PAYOS_CLIENT_ID / API_KEY / CHECKSUM_KEY");
        }
    }

    private long generatePayOsOrderCode() {
        long base = (System.currentTimeMillis() % 1_000_000_000L) * 1000L;
        return base + ThreadLocalRandom.current().nextInt(100, 999);
    }

    private String buildBankDescription(String orderCode) {
        String clean = orderCode.replaceAll("[^A-Za-z0-9]", "");
        String desc = "TT " + clean;
        return desc.length() > 25 ? desc.substring(0, 25) : desc;
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> asMap(Object obj) {
        return obj instanceof Map<?, ?> map ? (Map<String, Object>) map : null;
    }

    private String asString(Object obj) {
        return obj != null ? String.valueOf(obj) : null;
    }

    private Long asLong(Object obj) {
        if (obj instanceof Number n) {
            return n.longValue();
        }
        if (obj instanceof String s && !s.isBlank()) {
            try {
                return Long.parseLong(s.trim());
            } catch (NumberFormatException ignored) {
                return null;
            }
        }
        return null;
    }

    private String firstNonBlank(String a, String b) {
        return (a != null && !a.isBlank()) ? a : b;
    }

    private String extractFirstTransactionReference(Map<String, Object> data) {
        Object txs = data.get("transactions");
        if (txs instanceof List<?> list && !list.isEmpty()) {
            Map<String, Object> first = asMap(list.getFirst());
            if (first != null) {
                return asString(first.get("reference"));
            }
        }
        return null;
    }
}
