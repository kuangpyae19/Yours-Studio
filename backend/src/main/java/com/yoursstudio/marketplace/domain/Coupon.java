package com.yoursstudio.marketplace.domain;

import jakarta.persistence.*;
import lombok.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "coupons")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Coupon {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, unique = true)
    private String code;

    @Column(name = "description_en", nullable = false)
    private String descriptionEn;

    @Column(name = "description_my", nullable = false)
    private String descriptionMy;

    @Column(name = "discount_type", nullable = false)
    private String discountType; // PERCENTAGE | FIXED_MMK

    @Column(name = "discount_value", nullable = false)
    private long discountValue;

    @Column(name = "min_order_mmk", nullable = false)
    private long minOrderMmk;

    @Column(name = "max_discount_mmk")
    private Long maxDiscountMmk;

    @Column(name = "usage_limit")
    private Integer usageLimit;

    @Column(name = "used_count", nullable = false)
    private int usedCount;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    @Column(nullable = false)
    @Builder.Default
    private boolean active = true;
}
