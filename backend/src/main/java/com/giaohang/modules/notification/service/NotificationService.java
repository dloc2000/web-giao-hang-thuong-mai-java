package com.giaohang.modules.notification.service;

import com.giaohang.common.dto.PageResponse;
import com.giaohang.common.exception.AppException;
import com.giaohang.common.exception.ErrorCode;
import com.giaohang.modules.notification.dto.request.InternalBroadcastRequest;
import com.giaohang.modules.notification.dto.request.RegisterDeviceTokenRequest;
import com.giaohang.modules.notification.dto.request.UpdateNotificationPreferenceRequest;
import com.giaohang.modules.notification.dto.response.NotificationPreferenceResponse;
import com.giaohang.modules.notification.dto.response.NotificationResponse;
import com.giaohang.modules.notification.entity.DevicePlatform;
import com.giaohang.modules.notification.entity.Notification;
import com.giaohang.modules.notification.entity.NotificationPreference;
import com.giaohang.modules.notification.entity.NotificationType;
import com.giaohang.modules.notification.entity.PushStatus;
import com.giaohang.modules.notification.entity.UserDeviceToken;
import com.giaohang.modules.notification.event.ChatMessageSentEvent;
import com.giaohang.modules.notification.event.TicketCreatedEvent;
import com.giaohang.modules.notification.event.TicketUpdatedEvent;
import com.giaohang.modules.notification.repository.NotificationPreferenceRepository;
import com.giaohang.modules.notification.repository.NotificationRepository;
import com.giaohang.modules.notification.repository.UserDeviceTokenRepository;
import com.giaohang.modules.order.entity.Order;
import com.giaohang.modules.order.entity.OrderStatus;
import com.giaohang.modules.user.entity.Role;
import com.giaohang.modules.user.entity.User;
import com.giaohang.modules.user.repository.UserRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Slf4j
@Service
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final NotificationPreferenceRepository preferenceRepository;
    private final UserDeviceTokenRepository deviceTokenRepository;
    private final UserRepository userRepository;
    private final FirebasePushService firebasePushService;
    private final EmailNotificationService emailNotificationService;
    private final SimpMessagingTemplate messagingTemplate;

    public NotificationService(
            NotificationRepository notificationRepository,
            NotificationPreferenceRepository preferenceRepository,
            UserDeviceTokenRepository deviceTokenRepository,
            UserRepository userRepository,
            FirebasePushService firebasePushService,
            EmailNotificationService emailNotificationService,
            @Autowired(required = false) SimpMessagingTemplate messagingTemplate
    ) {
        this.notificationRepository = notificationRepository;
        this.preferenceRepository = preferenceRepository;
        this.deviceTokenRepository = deviceTokenRepository;
        this.userRepository = userRepository;
        this.firebasePushService = firebasePushService;
        this.emailNotificationService = emailNotificationService;
        this.messagingTemplate = messagingTemplate;
    }

    @Transactional(readOnly = true)
    public PageResponse<NotificationResponse> getMyNotifications(String userEmail, int page, int size) {
        User user = findUser(userEmail);
        Page<NotificationResponse> data = notificationRepository
                .findByUserIdOrderByCreatedAtDesc(user.getId(), PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 50)))
                .map(NotificationResponse::from);
        return PageResponse.from(data);
    }

    @Transactional(readOnly = true)
    public long getUnreadCount(String userEmail) {
        User user = findUser(userEmail);
        return notificationRepository.countByUserIdAndReadFalse(user.getId());
    }

    @Transactional(readOnly = true)
    public Map<String, Long> getUnreadSummary(String userEmail) {
        User user = findUser(userEmail);
        long total = notificationRepository.countByUserIdAndReadFalse(user.getId());
        long chat = notificationRepository.countByUserIdAndReadFalseAndTypeIn(
                user.getId(), List.of(NotificationType.CHAT_MESSAGE));
        long ticket = notificationRepository.countByUserIdAndReadFalseAndTypeIn(
                user.getId(), List.of(NotificationType.TICKET_CREATED, NotificationType.TICKET_UPDATED));
        return Map.of(
                "unreadCount", total,
                "chatUnreadCount", chat,
                "ticketUnreadCount", ticket
        );
    }

    @Transactional
    public int markCategoryAsRead(String userEmail, String category) {
        if (category == null || category.isBlank()) {
            return 0;
        }
        User user = findUser(userEmail);
        List<NotificationType> types = switch (category.trim().toUpperCase()) {
            case "CHAT" -> List.of(NotificationType.CHAT_MESSAGE);
            case "TICKET" -> List.of(NotificationType.TICKET_CREATED, NotificationType.TICKET_UPDATED);
            default -> List.of();
        };
        if (types.isEmpty()) {
            return 0;
        }
        return notificationRepository.markAsReadByUserIdAndTypes(user.getId(), types, Instant.now());
    }

    @Transactional
    public NotificationResponse markAsRead(String userEmail, UUID notificationId) {
        User user = findUser(userEmail);
        Notification notification = notificationRepository.findByIdAndUserId(notificationId, user.getId())
                .orElseThrow(() -> new AppException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy thông báo"));
        if (!notification.isRead()) {
            notification.setRead(true);
            notification.setReadAt(Instant.now());
            notificationRepository.save(notification);
        }
        return NotificationResponse.from(notification);
    }

    @Transactional
    public int markAllAsRead(String userEmail) {
        User user = findUser(userEmail);
        return notificationRepository.markAllAsReadByUserId(user.getId(), Instant.now());
    }

    @Transactional
    public NotificationPreferenceResponse getPreferences(String userEmail) {
        User user = findUser(userEmail);
        NotificationPreference pref = getOrCreatePreference(user);
        return NotificationPreferenceResponse.from(pref);
    }

    @Transactional
    public NotificationPreferenceResponse updatePreferences(String userEmail, UpdateNotificationPreferenceRequest req) {
        User user = findUser(userEmail);
        NotificationPreference pref = getOrCreatePreference(user);
        if (req.pushEnabled() != null) pref.setPushEnabled(req.pushEnabled());
        if (req.emailEnabled() != null) pref.setEmailEnabled(req.emailEnabled());
        if (req.inAppEnabled() != null) pref.setInAppEnabled(req.inAppEnabled());
        if (req.orderUpdatesEnabled() != null) pref.setOrderUpdatesEnabled(req.orderUpdatesEnabled());
        if (req.paymentUpdatesEnabled() != null) pref.setPaymentUpdatesEnabled(req.paymentUpdatesEnabled());
        if (req.promotionEnabled() != null) pref.setPromotionEnabled(req.promotionEnabled());
        return NotificationPreferenceResponse.from(preferenceRepository.save(pref));
    }

    @Transactional
    public void registerDeviceToken(String userEmail, RegisterDeviceTokenRequest req) {
        User user = findUser(userEmail);
        String tokenValue = req.fcmToken().trim();
        UserDeviceToken deviceToken = deviceTokenRepository.findByFcmToken(tokenValue)
                .orElseGet(() -> UserDeviceToken.builder().fcmToken(tokenValue).build());
        deviceToken.setUser(user);
        deviceToken.setPlatform(req.platform() != null ? req.platform() : DevicePlatform.WEB);
        deviceToken.setDeviceName(req.deviceName() != null ? req.deviceName().trim() : null);
        deviceToken.setActive(true);
        deviceToken.setLastUsedAt(Instant.now());
        deviceTokenRepository.save(deviceToken);
    }

    @Transactional
    public void deactivateDeviceToken(String userEmail, String fcmToken) {
        if (fcmToken == null || fcmToken.isBlank()) return;
        User user = findUser(userEmail);
        deviceTokenRepository.findByFcmToken(fcmToken.trim()).ifPresent(dt -> {
            if (dt.getUser().getId().equals(user.getId())) {
                dt.setActive(false);
                deviceTokenRepository.save(dt);
            }
        });
    }

    @Transactional
    public int sendInternalBroadcast(InternalBroadcastRequest req) {
        List<User> recipients = userRepository.findAllByRoleAndActiveTrue(req.targetRole());
        for (User recipient : recipients) {
            dispatchToUser(
                    recipient,
                    NotificationType.INTERNAL_BROADCAST,
                    req.title().trim(),
                    req.body().trim(),
                    req.linkUrl() != null ? req.linkUrl().trim() : "/admin",
                    "BROADCAST",
                    null,
                    false
            );
        }
        return recipients.size();
    }

    @Async
    @Transactional
    public void notifyOrderCreated(Order order) {
        // 1. Thông báo cho khách hàng
        dispatchToUser(
                order.getUser(),
                NotificationType.ORDER_CREATED,
                "Đặt hàng thành công #" + order.getOrderCode(),
                "Đơn hàng " + order.getOrderCode() + " tổng " + order.getTotalAmount().toPlainString() + " VND đã được tiếp nhận.",
                "/orders",
                "ORDER",
                order.getId(),
                true
        );

        // 2. Thông báo nội bộ cho toàn bộ ADMIN
        List<User> admins = userRepository.findAllByRoleAndActiveTrue(Role.ADMIN);
        for (User admin : admins) {
            if (!admin.getId().equals(order.getUser().getId())) {
                dispatchToUser(
                        admin,
                        NotificationType.INTERNAL_ORDER_ALERT,
                        "Đơn hàng mới #" + order.getOrderCode(),
                        "Khách " + order.getRecipientName() + " vừa đặt đơn trị giá " + order.getTotalAmount().toPlainString() + " VND.",
                        "/admin",
                        "ORDER",
                        order.getId(),
                        false
                );
            }
        }
    }

    @Async
    @Transactional
    public void notifyOrderStatusChanged(Order order, OrderStatus oldStatus, OrderStatus newStatus) {
        String statusLabel = translateOrderStatus(newStatus);
        String title = "Đơn hàng #" + order.getOrderCode() + " · " + statusLabel;
        String body = "Trạng thái đơn hàng của bạn vừa chuyển từ " + translateOrderStatus(oldStatus)
                + " sang " + statusLabel + ".";

        // 1. Thông báo + Email + Firebase Push cho khách hàng
        dispatchToUser(
                order.getUser(),
                NotificationType.ORDER_STATUS_CHANGED,
                title,
                body,
                "/orders",
                "ORDER",
                order.getId(),
                true
        );

        // 2. Nếu đơn sẵn sàng/đang xử lý -> bắn thông báo nội bộ cho SHIPPER
        if (newStatus == OrderStatus.PROCESSING || newStatus == OrderStatus.SHIPPING) {
            List<User> shippers = userRepository.findAllByRoleAndActiveTrue(Role.SHIPPER);
            for (User shipper : shippers) {
                dispatchToUser(
                        shipper,
                        NotificationType.INTERNAL_SHIPMENT_ASSIGNED,
                        "Cập nhật giao vận #" + order.getOrderCode(),
                        "Đơn hàng giao tới " + order.getShippingAddress() + " hiện ở trạng thái: " + statusLabel + ".",
                        "/orders",
                        "ORDER",
                        order.getId(),
                        false
                );
            }
        }
    }

    @Async
    @Transactional
    public void notifyPaymentSucceeded(Order order) {
        dispatchToUser(
                order.getUser(),
                NotificationType.PAYMENT_SUCCEEDED,
                "Thanh toán thành công #" + order.getOrderCode(),
                "Giao dịch VietQR payOS cho đơn hàng " + order.getOrderCode() + " đã được xác nhận.",
                "/orders",
                "ORDER",
                order.getId(),
                true
        );

        List<User> admins = userRepository.findAllByRoleAndActiveTrue(Role.ADMIN);
        for (User admin : admins) {
            if (!admin.getId().equals(order.getUser().getId())) {
                dispatchToUser(
                        admin,
                        NotificationType.PAYMENT_SUCCEEDED,
                        "Đã nhận thanh toán #" + order.getOrderCode(),
                        "Đơn hàng " + order.getOrderCode() + " đã thanh toán payOS thành công (" + order.getTotalAmount().toPlainString() + " VND).",
                        "/admin",
                        "ORDER",
                        order.getId(),
                        false
                );
            }
        }
    }

    @Transactional
    public void notifyChatMessageSent(ChatMessageSentEvent event) {
        String preview = (event.preview() != null && !event.preview().isBlank())
                ? event.preview()
                : "Bạn có một tin nhắn mới.";

        if (event.senderRole() == Role.ADMIN) {
            userRepository.findById(event.customerId()).ifPresent(customer -> {
                if (!customer.getId().equals(event.senderId())) {
                    dispatchToUser(
                            customer,
                            NotificationType.CHAT_MESSAGE,
                            "CSKH đã phản hồi tin nhắn của bạn",
                            preview,
                            "/tickets",
                            "CHAT_CONVERSATION",
                            event.conversationId(),
                            false
                    );
                }
            });
            return;
        }

        // Khách hàng nhắn tin -> ưu tiên báo cho Admin đang phụ trách, nếu chưa gán thì báo tất cả Admin active
        String title = "Tin nhắn mới từ " + (event.senderName() != null ? event.senderName() : "Khách hàng");
        if (event.assignedAdminId() != null) {
            userRepository.findById(event.assignedAdminId()).ifPresent(admin -> {
                if (admin.isActive() && !admin.getId().equals(event.senderId())) {
                    dispatchToUser(
                            admin,
                            NotificationType.CHAT_MESSAGE,
                            title,
                            preview,
                            "/admin/support",
                            "CHAT_CONVERSATION",
                            event.conversationId(),
                            false
                    );
                }
            });
            return;
        }

        List<User> admins = userRepository.findAllByRoleAndActiveTrue(Role.ADMIN);
        for (User admin : admins) {
            if (!admin.getId().equals(event.senderId())) {
                dispatchToUser(
                        admin,
                        NotificationType.CHAT_MESSAGE,
                        title,
                        preview,
                        "/admin/support",
                        "CHAT_CONVERSATION",
                        event.conversationId(),
                        false
                );
            }
        }
    }

    @Transactional
    public void notifyTicketCreated(TicketCreatedEvent event) {
        // 1. Thông báo xác nhận cho khách hàng
        userRepository.findByEmail(event.customerEmail().toLowerCase()).ifPresent(customer ->
                dispatchToUser(
                        customer,
                        NotificationType.TICKET_CREATED,
                        "Đã tiếp nhận yêu cầu hỗ trợ #" + event.ticketCode(),
                        "Yêu cầu \"" + event.subject() + "\" (đơn " + event.orderCode() + ") đã được gửi tới đội ngũ CSKH.",
                        "/tickets",
                        "TICKET",
                        event.ticketId(),
                        false
                )
        );

        // 2. Thông báo nội bộ cho toàn bộ ADMIN
        List<User> admins = userRepository.findAllByRoleAndActiveTrue(Role.ADMIN);
        String adminTitle = "Ticket hỗ trợ mới #" + event.ticketCode() + " (" + event.priority() + ")";
        String adminBody = "Khách " + event.customerName() + " (đơn " + event.orderCode() + "): " + event.subject();
        for (User admin : admins) {
            if (!admin.getEmail().equalsIgnoreCase(event.customerEmail())) {
                dispatchToUser(
                        admin,
                        NotificationType.TICKET_CREATED,
                        adminTitle,
                        adminBody,
                        "/admin/tickets",
                        "TICKET",
                        event.ticketId(),
                        false
                );
            }
        }
    }

    @Transactional
    public void notifyTicketUpdated(TicketUpdatedEvent event) {
        String statusLabel = translateTicketStatus(event.status());
        String body = (event.adminNote() != null && !event.adminNote().isBlank())
                ? "Phản hồi từ CSKH: " + event.adminNote()
                : "Yêu cầu \"" + event.subject() + "\" (đơn " + event.orderCode() + ") đã chuyển sang trạng thái: " + statusLabel + ".";

        userRepository.findByEmail(event.customerEmail().toLowerCase()).ifPresent(customer ->
                dispatchToUser(
                        customer,
                        NotificationType.TICKET_UPDATED,
                        "Cập nhật ticket #" + event.ticketCode() + " · " + statusLabel,
                        body,
                        "/tickets",
                        "TICKET",
                        event.ticketId(),
                        false
                )
        );
    }

    private void dispatchToUser(
            User user,
            NotificationType type,
            String title,
            String body,
            String linkUrl,
            String refType,
            UUID refId,
            boolean allowEmail
    ) {
        NotificationPreference pref = getOrCreatePreference(user);
        if (!isCategoryAllowed(pref, type)) {
            return;
        }

        PushStatus pushStatus = PushStatus.SKIPPED;
        if (pref.isPushEnabled()) {
            pushStatus = firebasePushService.sendToUser(
                    user.getId(),
                    title,
                    body,
                    Map.of(
                            "type", type.name(),
                            "linkUrl", linkUrl != null ? linkUrl : "/",
                            "referenceId", refId != null ? refId.toString() : ""
                    )
            );
        }

        boolean emailSent = false;
        if (allowEmail && pref.isEmailEnabled()) {
            emailSent = emailNotificationService.sendOrderEmail(
                    user.getEmail(),
                    "[GiaoHang] " + title,
                    title,
                    body,
                    linkUrl
            );
        }

        if (pref.isInAppEnabled()) {
            Notification saved = notificationRepository.save(Notification.builder()
                    .user(user)
                    .type(type)
                    .title(title)
                    .body(body)
                    .linkUrl(linkUrl)
                    .referenceType(refType)
                    .referenceId(refId)
                    .pushStatus(pushStatus)
                    .emailSent(emailSent)
                    .build());

            if (messagingTemplate != null) {
                try {
                    messagingTemplate.convertAndSend(
                            "/topic/notifications/" + user.getId(),
                            NotificationResponse.from(saved)
                    );
                } catch (Exception ex) {
                    log.debug("WebSocket notification push skipped: {}", ex.getMessage());
                }
            }
        }
    }

    private boolean isCategoryAllowed(NotificationPreference pref, NotificationType type) {
        return switch (type) {
            case ORDER_CREATED, ORDER_STATUS_CHANGED -> pref.isOrderUpdatesEnabled();
            case PAYMENT_SUCCEEDED -> pref.isPaymentUpdatesEnabled();
            case PROMOTION -> pref.isPromotionEnabled();
            case CHAT_MESSAGE, TICKET_CREATED, TICKET_UPDATED,
                 INTERNAL_ORDER_ALERT, INTERNAL_SHIPMENT_ASSIGNED, INTERNAL_BROADCAST, SYSTEM -> true;
        };
    }

    private NotificationPreference getOrCreatePreference(User user) {
        return preferenceRepository.findByUserId(user.getId())
                .orElseGet(() -> preferenceRepository.save(NotificationPreference.builder().user(user).build()));
    }

    private User findUser(String email) {
        return userRepository.findByEmail(email.toLowerCase())
                .orElseThrow(() -> new AppException(ErrorCode.RESOURCE_NOT_FOUND, "Không tìm thấy người dùng"));
    }

    private String translateOrderStatus(OrderStatus status) {
        return switch (status) {
            case PENDING -> "Chờ xử lý";
            case PROCESSING -> "Đang xử lý";
            case SHIPPING -> "Đang giao hàng";
            case DELIVERED -> "Đã giao thành công";
            case CANCELLED -> "Đã hủy";
            case ON_HOLD -> "Tạm giữ";
            case RETURNED -> "Hoàn hàng";
        };
    }

    private String translateTicketStatus(String status) {
        if (status == null) return "Đang xử lý";
        return switch (status.toUpperCase()) {
            case "OPEN" -> "Mới mở";
            case "IN_PROGRESS" -> "Đang xử lý";
            case "RESOLVED" -> "Đã giải quyết";
            case "CLOSED" -> "Đã đóng";
            default -> status;
        };
    }
}
