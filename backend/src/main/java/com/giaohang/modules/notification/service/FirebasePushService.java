package com.giaohang.modules.notification.service;

import com.giaohang.modules.notification.entity.PushStatus;
import com.giaohang.modules.notification.entity.UserDeviceToken;
import com.giaohang.modules.notification.repository.UserDeviceTokenRepository;
import com.google.firebase.messaging.BatchResponse;
import com.google.firebase.messaging.FirebaseMessaging;
import com.google.firebase.messaging.FirebaseMessagingException;
import com.google.firebase.messaging.MessagingErrorCode;
import com.google.firebase.messaging.MulticastMessage;
import com.google.firebase.messaging.Notification;
import com.google.firebase.messaging.SendResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@Slf4j
@Service
public class FirebasePushService {

    private final FirebaseMessaging firebaseMessaging;
    private final UserDeviceTokenRepository deviceTokenRepository;

    public FirebasePushService(
            @Autowired(required = false) FirebaseMessaging firebaseMessaging,
            UserDeviceTokenRepository deviceTokenRepository
    ) {
        this.firebaseMessaging = firebaseMessaging;
        this.deviceTokenRepository = deviceTokenRepository;
    }

    @Transactional
    public PushStatus sendToUser(UUID userId, String title, String body, Map<String, String> data) {
        List<UserDeviceToken> tokens = deviceTokenRepository.findAllByUserIdAndActiveTrue(userId);
        if (tokens.isEmpty()) {
            return PushStatus.SKIPPED;
        }
        if (firebaseMessaging == null) {
            log.info("[FCM-DRY-RUN] userId={} title='{}' body='{}' tokens={}", userId, title, body, tokens.size());
            return PushStatus.SKIPPED;
        }

        List<String> tokenStrings = tokens.stream().map(UserDeviceToken::getFcmToken).toList();
        MulticastMessage.Builder builder = MulticastMessage.builder()
                .addAllTokens(tokenStrings)
                .setNotification(Notification.builder()
                        .setTitle(title)
                        .setBody(body)
                        .build());

        if (data != null && !data.isEmpty()) {
            builder.putAllData(data);
        }

        try {
            BatchResponse response = firebaseMessaging.sendEachForMulticast(builder.build());
            List<SendResponse> results = response.getResponses();
            for (int i = 0; i < results.size(); i++) {
                SendResponse sr = results.get(i);
                if (!sr.isSuccessful() && sr.getException() != null) {
                    FirebaseMessagingException ex = sr.getException();
                    if (ex.getMessagingErrorCode() == MessagingErrorCode.UNREGISTERED
                            || ex.getMessagingErrorCode() == MessagingErrorCode.INVALID_ARGUMENT) {
                        UserDeviceToken badToken = tokens.get(i);
                        badToken.setActive(false);
                        deviceTokenRepository.save(badToken);
                        log.info("Deactivated invalid/unregistered FCM token id={}", badToken.getId());
                    }
                }
            }
            if (response.getSuccessCount() == tokenStrings.size()) {
                return PushStatus.SENT;
            }
            return response.getSuccessCount() > 0 ? PushStatus.PARTIAL : PushStatus.FAILED;
        } catch (Exception ex) {
            log.error("Failed to send FCM multicast to userId={}: {}", userId, ex.getMessage(), ex);
            return PushStatus.FAILED;
        }
    }
}
