package com.yoursstudio.marketplace.domain;

import jakarta.persistence.*;
import lombok.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "cancel_requests")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class CancelRequest {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_id", nullable = false, unique = true)
    private Order order;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "customer_id", nullable = false)
    private User customer;

    @Column(nullable = false)
    private String reason;

    @Column(name = "refundable_mmk", nullable = false)
    private long refundableMmk;

    @Column(name = "forfeited_deposit", nullable = false)
    private long forfeitedDeposit;

    @Column(nullable = false)
    @Builder.Default
    private String status = "PENDING"; // PENDING | APPROVED | REJECTED

    @Column(name = "admin_note")
    private String adminNote;

    @Column(name = "reviewed_by")
    private UUID reviewedBy;

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private Instant createdAt = Instant.now();

    @Column(name = "reviewed_at")
    private Instant reviewedAt;
}
