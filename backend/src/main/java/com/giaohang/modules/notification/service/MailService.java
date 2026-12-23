package com.giaohang.modules.notification.service;

import com.giaohang.modules.notification.event.OrderCreatedEvent;
import com.giaohang.modules.notification.event.TicketCreatedEvent;
import com.giaohang.modules.notification.event.TicketUpdatedEvent;
import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.text.NumberFormat;
import java.util.Locale;

@Slf4j
@Service
@RequiredArgsConstructor
public class MailService {

    private final JavaMailSender mailSender;

    @Value("${app.mail.enabled:false}")
    private boolean mailEnabled;

    @Value("${app.mail.from:no-reply@giaohang.vn}")
    private String fromAddress;

    @Value("${app.mail.admin-email:admin@giaohang.vn}")
    private String adminEmail;

    public void sendOrderCreatedEmail(OrderCreatedEvent event) {
        String subject = "[GiaoHang] Xác nhận đặt hàng thành công - " + event.orderCode();
        String formattedTotal = formatVnd(event.totalAmount());
        String body = """
                Xin chào %s,

                Cảm ơn bạn đã đặt hàng tại GiaoHang! Đơn hàng của bạn đã được ghi nhận ở trạng thái PENDING.

                - Mã đơn hàng: %s
                - Tổng tiền tạm tính: %s
                - Địa chỉ giao hàng: %s

                Chúng tôi sẽ xử lý và giao hàng trong thời gian sớm nhất.

                Trân trọng,
                Đội ngũ GiaoHang
                """.formatted(
                event.recipientName(),
                event.orderCode(),
                formattedTotal,
                event.shippingAddress()
        );

        sendPlainText(event.customerEmail(), subject, body);
    }

    public void sendTicketCreatedEmail(TicketCreatedEvent event) {
        String subject = "[GiaoHang CSKH] Ticket mới " + event.ticketCode() + " (" + event.priority() + ")";
        String body = """
                Có một yêu cầu hỗ trợ / khiếu nại mới từ khách hàng:

                - Mã ticket: %s
                - Mã đơn hàng: %s
                - Khách hàng: %s (%s)
                - Mức độ ưu tiên: %s
                - Tiêu đề: %s

                Vui lòng vào trang Quản lý -> Ticket / Khiếu nại để xử lý.
                """.formatted(
                event.ticketCode(),
                event.orderCode(),
                event.customerName(),
                event.customerEmail(),
                event.priority(),
                event.subject()
        );

        sendPlainText(adminEmail, subject, body);
    }

    public void sendTicketUpdatedEmail(TicketUpdatedEvent event) {
        String subject = "[GiaoHang] Cập nhật yêu cầu hỗ trợ " + event.ticketCode();
        String note = (event.adminNote() != null && !event.adminNote().isBlank())
                ? event.adminNote()
                : "Chưa có ghi chú thêm.";
        String body = """
                Xin chào %s,

                Yêu cầu hỗ trợ của bạn vừa được cập nhật:

                - Mã ticket: %s
                - Mã đơn hàng: %s
                - Tiêu đề: %s
                - Trạng thái mới: %s
                - Phản hồi từ CSKH: %s

                Trân trọng,
                Đội ngũ CSKH GiaoHang
                """.formatted(
                event.customerName(),
                event.ticketCode(),
                event.orderCode(),
                event.subject(),
                event.status(),
                note
        );

        sendPlainText(event.customerEmail(), subject, body);
    }

    private void sendPlainText(String to, String subject, String body) {
        if (!mailEnabled) {
            log.info("[MAIL-DRY-RUN] to={} | subject={} | body=\n{}", to, subject, body);
            return;
        }

        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, false, "UTF-8");
            helper.setFrom(fromAddress);
            helper.setTo(to);
            helper.setSubject(subject);
            helper.setText(body, false);
            mailSender.send(message);
            log.info("Sent email to={} subject={}", to, subject);
        } catch (MessagingException ex) {
            throw new IllegalStateException("Không thể khởi tạo email UTF-8", ex);
        }
    }

    private String formatVnd(java.math.BigDecimal amount) {
        NumberFormat formatter = NumberFormat.getNumberInstance(Locale.of("vi", "VN"));
        formatter.setMaximumFractionDigits(0);
        return formatter.format(amount) + " ₫";
    }
}
