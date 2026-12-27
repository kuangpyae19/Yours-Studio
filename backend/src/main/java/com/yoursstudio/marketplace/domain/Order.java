package com.yoursstudio.marketplace.domain;

import jakarta.persistence.*;
import lombok.*;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "orders")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Order {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "order_number", nullable = false, unique = true)
    private String orderNumber;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "customer_id", nullable = false)
    private User customer;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private OrderStatus status;

    @Enumerated(EnumType.STRING)
    @Column(name = "payment_method", nullable = false)
    private PaymentMethod paymentMethod;

    @Column(name = "coupon_code")
    private String couponCode;

    @Column(name = "subtotal_mmk", nullable = false)
    private long subtotalMmk;

    @Column(name = "discount_mmk", nullable = false)
    private long discountMmk;

    @Column(name = "shipping_fee_mmk", nullable = false)
    private long shippingFeeMmk;

    @Column(name = "grand_total_mmk", nullable = false)
    private long grandTotalMmk;

    @Column(name = "deposit_required_mmk", nullable = false)
    private long depositRequiredMmk;

    @Column(name = "paid_amount_mmk", nullable = false)
    private long paidAmountMmk;

    @Column(name = "cod_remaining_mmk", nullable = false)
    private long codRemainingMmk;

    @Column(name = "shipping_recipient", nullable = false)
    private String shippingRecipient;

    @Column(name = "shipping_phone", nullable = false)
    private String shippingPhone;

    @Column(name = "shipping_region", nullable = false)
    private String shippingRegion;

    @Column(name = "shipping_township", nullable = false)
    private String shippingTownship;

    @Column(name = "shipping_street", nullable = false)
    private String shippingStreet;

    @Column(name = "tracking_number")
    private String trackingNumber;

    @OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<OrderItem> items = new ArrayList<>();

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    @Builder.Default
    private Instant updatedAt = Instant.now();
}
