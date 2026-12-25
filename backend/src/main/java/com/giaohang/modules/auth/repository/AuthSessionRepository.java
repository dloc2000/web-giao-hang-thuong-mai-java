package com.giaohang.modules.auth.repository;

import com.giaohang.modules.auth.entity.AuthSession;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

public interface AuthSessionRepository extends JpaRepository<AuthSession, UUID> {
    Optional<AuthSession> findBySessionTokenHashAndRevokedAtIsNullAndExpiresAtAfter(String tokenHash, Instant now);

    @Modifying
    @Query("delete from AuthSession s where s.expiresAt < :now or (s.revokedAt is not null and s.revokedAt < :revokedBefore)")
    int purgeExpiredOrRevoked(@Param("now") Instant now, @Param("revokedBefore") Instant revokedBefore);
}
