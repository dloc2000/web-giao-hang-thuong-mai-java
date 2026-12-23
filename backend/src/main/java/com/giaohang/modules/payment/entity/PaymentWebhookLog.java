package com.giaohang.modules.payment.entity;

import com.giaohang.common.entity.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.UUID;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(
        name = "payment_webhook_logs",
        indexes = {
                @Index(name = "idx_payment_webhook_logs_payment_id", columnList = "payment_id")
        }
)
public class PaymentWebhookLog extends BaseEntity {

    @Column(name = "payment_id")
    private UUID paymentId;

    @Column(name = "provider", nullable = false, length = 30)
    private String provider;

    @Column(name = "payos_order_code")
    private Long payosOrderCode;

    @Column(name = "signature", columnDefinition = "text")
    private String signature;

    @Column(name = "signature_valid", nullable = false)
    @Builder.Default
    private boolean signatureValid = false;

    @Column(name = "payload", nullable = false, columnDefinition = "text")
    private String payload;

    @Column(name = "processing_status", nullable = false, length = 30)
    @Builder.Default
    private String processingStatus = "RECEIVED";

    @Column(name = "error_message", columnDefinition = "text")
    private String errorMessage;
}
