package com.yoursstudio.marketplace.domain;

import jakarta.persistence.*;
import lombok.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "notifications")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Notification {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "recipient_id", nullable = false)
    private UUID recipientId;

    @Column(name = "target_center", nullable = false)
    private String targetCenter; // CUSTOMER | SELLER | ADMIN

    @Column(nullable = false)
    private String category;

    @Column(name = "title_en", nullable = false)
    private String titleEn;

    @Column(name = "title_my", nullable = false)
    private String titleMy;

    @Column(name = "body_en", nullable = false)
    private String bodyEn;

    @Column(name = "body_my", nullable = false)
    private String bodyMy;

    @Column(name = "action_url")
    private String actionUrl;

    @Column(name = "is_read", nullable = false)
    @Builder.Default
    private boolean read = false;

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private Instant createdAt = Instant.now();
}
