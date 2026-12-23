package com.giaohang.modules.notification.entity;

import com.giaohang.common.entity.BaseEntity;
import com.giaohang.modules.user.entity.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Entity
@Table(name = "notification_preferences")
public class NotificationPreference extends BaseEntity {

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Column(name = "push_enabled", nullable = false)
    @Builder.Default
    private boolean pushEnabled = true;

    @Column(name = "email_enabled", nullable = false)
    @Builder.Default
    private boolean emailEnabled = true;

    @Column(name = "in_app_enabled", nullable = false)
    @Builder.Default
    private boolean inAppEnabled = true;

    @Column(name = "order_updates_enabled", nullable = false)
    @Builder.Default
    private boolean orderUpdatesEnabled = true;

    @Column(name = "payment_updates_enabled", nullable = false)
    @Builder.Default
    private boolean paymentUpdatesEnabled = true;

    @Column(name = "promotion_enabled", nullable = false)
    @Builder.Default
    private boolean promotionEnabled = true;
}
