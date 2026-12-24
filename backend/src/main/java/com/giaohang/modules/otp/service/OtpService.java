package com.giaohang.modules.otp.service;

import com.giaohang.modules.notification.service.EmailNotificationService;
import com.giaohang.modules.otp.entity.Otp;
import com.giaohang.modules.otp.repository.OtpRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class OtpService {

    private static final Duration OTP_TTL = Duration.ofMinutes(5);
    private static final int MAX_ATTEMPTS = 5;

    private final OtpRepository otpRepository;
    private final EmailService emailService;
    private final EmailNotificationService emailNotificationService;
    private final SecureRandom secureRandom = new SecureRandom();

    @Transactional
    public void sendOtp(String email, String purpose) {
        String normalizedEmail = normalizeEmail(email);
        String normalizedPurpose = normalizePurpose(purpose);

        otpRepository.findFirstByEmailAndPurposeAndUsedFalseOrderByCreatedAtDesc(
                normalizedEmail, normalizedPurpose
        ).ifPresent(previous -> previous.setUsed(true));

        String code = "%06d".formatted(secureRandom.nextInt(1_000_000));
        Otp otp = Otp.builder()
                .email(normalizedEmail)
                .purpose(normalizedPurpose)
                .codeHash(hash(code))
                .expiresAt(Instant.now().plus(OTP_TTL))
                .attemptCount(0)
                .used(false)
                .build();
        otpRepository.save(otp);

        // Send only after the new OTP record has been persisted in this transaction.
        emailService.sendOtp(normalizedEmail, code);
        emailNotificationService.sendOtpEmail(normalizedEmail, code);
    }

    @Transactional
    public boolean verifyOtp(String email, String purpose, String code) {
        String normalizedEmail = normalizeEmail(email);
        String normalizedPurpose = normalizePurpose(purpose);
        Otp otp = otpRepository.findFirstByEmailAndPurposeAndUsedFalseOrderByCreatedAtDesc(
                        normalizedEmail, normalizedPurpose)
                .orElse(null);

        if (otp == null || otp.getExpiresAt().isBefore(Instant.now())
                || otp.getAttemptCount() >= MAX_ATTEMPTS) {
            return false;
        }

        otp.setAttemptCount(otp.getAttemptCount() + 1);
        if (!MessageDigest.isEqual(
                otp.getCodeHash().getBytes(StandardCharsets.US_ASCII),
                hash(code).getBytes(StandardCharsets.US_ASCII))) {
            if (otp.getAttemptCount() >= MAX_ATTEMPTS) {
                otp.setUsed(true);
            }
            return false;
        }

        otp.setVerifiedAt(Instant.now());
        otp.setUsed(true);
        return true;
    }

    @Transactional
    public boolean consumeVerifiedOtp(String email, String purpose) {
        Otp otp = otpRepository.findFirstByEmailAndPurposeAndVerifiedAtIsNotNullAndUsedFalseAndExpiresAtAfterOrderByCreatedAtDesc(
                normalizeEmail(email), normalizePurpose(purpose), Instant.now()).orElse(null);
        if (otp == null) return false;
        otp.setUsed(true);
        return true;
    }

    private String normalizeEmail(String email) {
        if (email == null || email.isBlank()) throw new IllegalArgumentException("Email không hợp lệ");
        return email.trim().toLowerCase(Locale.ROOT);
    }

    private String normalizePurpose(String purpose) {
        if (purpose == null || purpose.isBlank()) throw new IllegalArgumentException("Mục đích OTP không hợp lệ");
        return purpose.trim().toUpperCase(Locale.ROOT);
    }

    private String hash(String code) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(code.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("Không hỗ trợ SHA-256", e);
        }
    }
}
