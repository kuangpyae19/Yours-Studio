package com.yoursstudio.marketplace.domain;

import jakarta.persistence.*;
import lombok.*;
import java.util.UUID;

@Entity
@Table(name = "order_items")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class OrderItem {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_id", nullable = false)
    private Order order;

    @Column(name = "product_id", nullable = false)
    private UUID productId;

    @Column(name = "variant_id", nullable = false)
    private UUID variantId;

    @Column(name = "seller_id", nullable = false)
    private UUID sellerId;

    @Column(name = "product_name_en", nullable = false)
    private String productNameEn;

    @Column(name = "product_name_my", nullable = false)
    private String productNameMy;

    @Column(nullable = false)
    private String size;

    @Column(name = "color_name", nullable = false)
    private String colorName;

    @Column(name = "unit_price_mmk", nullable = false)
    private long unitPriceMmk;

    @Column(nullable = false)
    private int quantity;

    @Column(name = "line_total_mmk", nullable = false)
    private long lineTotalMmk;
}
