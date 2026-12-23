package com.giaohang.modules.notification.listener;

import com.giaohang.modules.notification.event.OrderCreatedEvent;
import com.giaohang.modules.notification.event.TicketCreatedEvent;
import com.giaohang.modules.notification.event.TicketUpdatedEvent;
import com.giaohang.modules.notification.service.EmailNotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Slf4j
@Component
@RequiredArgsConstructor
public class NotificationEventListener {

    private final EmailNotificationService emailNotificationService;

    @Async("mailTaskExecutor")
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onOrderCreated(OrderCreatedEvent event) {
        try {
            emailNotificationService.sendOrderCreatedEmail(event);
        } catch (Exception ex) {
            log.error("Failed to send order created email for orderCode={}", event.orderCode(), ex);
        }
    }

    @Async("mailTaskExecutor")
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onTicketCreated(TicketCreatedEvent event) {
        try {
            emailNotificationService.sendTicketCreatedEmail(event);
        } catch (Exception ex) {
            log.error("Failed to send ticket created email for ticketCode={}", event.ticketCode(), ex);
        }
    }

    @Async("mailTaskExecutor")
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onTicketUpdated(TicketUpdatedEvent event) {
        try {
            emailNotificationService.sendTicketUpdatedEmail(event);
        } catch (Exception ex) {
            log.error("Failed to send ticket updated email for ticketCode={}", event.ticketCode(), ex);
        }
    }
}
