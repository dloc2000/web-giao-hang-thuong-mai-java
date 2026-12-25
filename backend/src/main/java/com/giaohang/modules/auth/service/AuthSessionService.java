package com.giaohang.modules.auth.service;

import com.giaohang.modules.auth.entity.AuthSession;
import com.giaohang.modules.auth.repository.AuthSessionRepository;
import com.giaohang.modules.user.entity.User;
import com.giaohang.security.CustomUserDetailsService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class AuthSessionService {
    private final AuthSessionRepository repository;
    private final CustomUserDetailsService userDetailsService;
    private final SecureRandom secureRandom = new SecureRandom();

    @Value("${app.session.expiration-ms:604800000}")
    private long expirationMs;

    @Transactional
    public IssuedAuthSession create(User user) {
        Instant now = Instant.now();
        repository.purgeExpiredOrRevoked(now, now.minusSeconds(86400));
        String sessionId = randomValue();
        String csrfToken = randomValue();
        AuthSession session = new AuthSession();
        session.setUser(user);
        session.setSessionTokenHash(hash(sessionId));
        session.setCsrfTokenHash(hash(csrfToken));
        session.setExpiresAt(now.plusMillis(expirationMs));
        repository.save(session);
        return new IssuedAuthSession(sessionId, csrfToken,
                com.giaohang.modules.user.dto.response.UserResponse.from(user));
    }

    @Transactional(readOnly = true)
    public Optional<UserDetails> authenticate(String sessionId) {
        if (sessionId == null || sessionId.isBlank()) return Optional.empty();
        return repository.findBySessionTokenHashAndRevokedAtIsNullAndExpiresAtAfter(hash(sessionId), Instant.now())
                .filter(session -> session.getUser().isActive())
                .map(session -> userDetailsService.loadUserByUsername(session.getUser().getEmail()));
    }

    @Transactional(readOnly = true)
    public boolean validCsrf(String sessionId, String csrfToken) {
        if (sessionId == null || csrfToken == null) return false;
        return repository.findBySessionTokenHashAndRevokedAtIsNullAndExpiresAtAfter(hash(sessionId), Instant.now())
                .map(session -> MessageDigest.isEqual(
                        session.getCsrfTokenHash().getBytes(StandardCharsets.US_ASCII),
                        hash(csrfToken).getBytes(StandardCharsets.US_ASCII)))
                .orElse(false);
    }

    @Transactional
    public Optional<IssuedAuthSession> rotate(String currentSessionId) {
        if (currentSessionId == null) return Optional.empty();
        return repository.findBySessionTokenHashAndRevokedAtIsNullAndExpiresAtAfter(hash(currentSessionId), Instant.now())
                .filter(session -> session.getUser().isActive())
                .map(session -> {
                    session.setRevokedAt(Instant.now());
                    return create(session.getUser());
                });
    }

    @Transactional
    public void revoke(String sessionId) {
        if (sessionId == null || sessionId.isBlank()) return;
        repository.findBySessionTokenHashAndRevokedAtIsNullAndExpiresAtAfter(hash(sessionId), Instant.now())
                .ifPresent(session -> session.setRevokedAt(Instant.now()));
    }

    private String randomValue() {
        byte[] bytes = new byte[32];
        secureRandom.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private String hash(String value) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(value.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception ex) {
            throw new IllegalStateException("SHA-256 unavailable", ex);
        }
    }
}
