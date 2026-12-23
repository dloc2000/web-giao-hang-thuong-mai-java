package com.giaohang.modules.otp.repository;

import org.springframework.data.jpa.repository.JpaRepository;

import com.giaohang.modules.otp.entity.Otp;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

public interface OtpRepository extends JpaRepository<Otp, UUID> {
    Optional<Otp> findFirstByEmailAndPurposeAndUsedFalseOrderByCreatedAtDesc(String email, String purpose);

    Optional<Otp> findFirstByEmailAndPurposeAndVerifiedAtIsNotNullAndUsedFalseAndExpiresAtAfterOrderByCreatedAtDesc(
            String email, String purpose, Instant now);

    long deleteByExpiresAtBefore(Instant cutoff);
}
