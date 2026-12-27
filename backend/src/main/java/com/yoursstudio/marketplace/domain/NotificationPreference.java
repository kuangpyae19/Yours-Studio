package com.yoursstudio.marketplace.domain;

import jakarta.persistence.*;
import lombok.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "notification_preferences")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class NotificationPreference {
    @Id
    @Column(name = "user_id")
    private UUID userId;

    @Column(name = "websocket_enabled", nullable = false)
    @Builder.Default
    private boolean websocketEnabled = true;

    @Column(name = "email_enabled", nullable = false)
    @Builder.Default
    private boolean emailEnabled = true;

    @Column(name = "web_push_enabled", nullable = false)
    @Builder.Default
    private boolean webPushEnabled = false;

    @Column(name = "order_updates", nullable = false)
    @Builder.Default
    private boolean orderUpdates = true;

    @Column(name = "payment_alerts", nullable = false)
    @Builder.Default
    private boolean paymentAlerts = true;

    @Column(name = "price_drop_alerts", nullable = false)
    @Builder.Default
    private boolean priceDropAlerts = true;

    @Column(nullable = false)
    @Builder.Default
    private boolean promotions = true;

    @Column(name = "low_stock_alerts", nullable = false)
    @Builder.Default
    private boolean lowStockAlerts = true;

    @Column(name = "updated_at", nullable = false)
    @Builder.Default
    private Instant updatedAt = Instant.now();
}
