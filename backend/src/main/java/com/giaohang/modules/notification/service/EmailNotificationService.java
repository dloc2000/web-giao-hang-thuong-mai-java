package com.giaohang.modules.notification.service;

import com.giaohang.modules.notification.config.NotificationProperties;
import jakarta.mail.internet.MimeMessage;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;

@Slf4j
@Service
public class EmailNotificationService {

    private final JavaMailSender mailSender;
    private final NotificationProperties properties;

    public EmailNotificationService(
            @Autowired(required = false) JavaMailSender mailSender,
            NotificationProperties properties
    ) {
        this.mailSender = mailSender;
        this.properties = properties;
    }

    public boolean sendOrderEmail(String toEmail, String subject, String title, String messageBody, String ctaUrl) {
        if (toEmail == null || toEmail.isBlank()) {
            return false;
        }
        if (!properties.mailEnabled() || mailSender == null) {
            log.info("[EMAIL-DRY-RUN] to={} subject='{}' body='{}'", toEmail, subject, messageBody);
            return false;
        }

        try {
            MimeMessage mimeMessage = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(mimeMessage, true, StandardCharsets.UTF_8.name());
            helper.setFrom(properties.resolvedMailFrom());
            helper.setTo(toEmail);
            helper.setSubject(subject);

            String fullLink = (ctaUrl != null && ctaUrl.startsWith("http"))
                    ? ctaUrl
                    : properties.resolvedFrontendUrl() + (ctaUrl != null ? ctaUrl : "/orders");

            String html = """
                    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;">
                      <div style="background:#0f172a;color:#ffffff;padding:18px 24px;">
                        <h2 style="margin:0;font-size:18px;">GiaoHang Commerce</h2>
                      </div>
                      <div style="padding:24px;color:#1e293b;line-height:1.6;">
                        <h3 style="margin-top:0;color:#0f172a;">%s</h3>
                        <p style="margin:12px 0;">%s</p>
                        <p style="margin:24px 0 0;">
                          <a href="%s" style="display:inline-block;background:#0f172a;color:#ffffff;text-decoration:none;padding:10px 18px;border-radius:6px;font-weight:600;font-size:14px;">
                            Xem chi tiết đơn hàng
                          </a>
                        </p>
                      </div>
                      <div style="background:#f8fafc;padding:12px 24px;font-size:12px;color:#64748b;">
                        Bạn nhận được email này vì đã bật thông báo email trong Cài đặt thông báo.
                      </div>
                    </div>
                    """.formatted(title, messageBody, fullLink);

            helper.setText(html, true);
            mailSender.send(mimeMessage);
            return true;
        } catch (Exception ex) {
            log.error("Failed to send email to {}: {}", toEmail, ex.getMessage(), ex);
            return false;
        }
    }
}
