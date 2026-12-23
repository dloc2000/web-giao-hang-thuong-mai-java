package com.giaohang.modules.notification.config;

import com.google.auth.oauth2.GoogleCredentials;
import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;
import com.google.firebase.messaging.FirebaseMessaging;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.io.FileInputStream;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;

@Slf4j
@Configuration
public class FirebaseConfig {

    @Value("${app.firebase.credentials-path:}")
    private String credentialsPath;

    @Bean
    public FirebaseMessaging firebaseMessaging() {
        if (credentialsPath == null || credentialsPath.isBlank()) {
            log.info("Firebase credentials path not configured; FCM push notifications disabled.");
            return null;
        }

        Path path = Path.of(credentialsPath.trim());
        if (!Files.exists(path)) {
            Path fallback = Path.of("backend").resolve(credentialsPath.trim());
            if (Files.exists(fallback)) {
                path = fallback;
            } else {
                log.warn("Firebase credentials file not found at '{}'; FCM push disabled.", credentialsPath);
                return null;
            }
        }

        try (InputStream serviceAccount = new FileInputStream(path.toFile())) {
            FirebaseApp app;
            if (FirebaseApp.getApps().isEmpty()) {
                FirebaseOptions options = FirebaseOptions.builder()
                        .setCredentials(GoogleCredentials.fromStream(serviceAccount))
                        .build();
                app = FirebaseApp.initializeApp(options);
                log.info("Initialized Firebase Admin SDK successfully from {}", path.toAbsolutePath());
            } else {
                app = FirebaseApp.getInstance();
            }
            return FirebaseMessaging.getInstance(app);
        } catch (Exception ex) {
            log.error("Failed to initialize Firebase Admin SDK: {}", ex.getMessage(), ex);
            return null;
        }
    }
}
