package com.yoursstudio.marketplace.domain;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "products")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Product {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "seller_id", nullable = false)
    private Seller seller;

    @Column(name = "category_id", nullable = false)
    private UUID categoryId;

    @Column(nullable = false, unique = true)
    private String slug;

    @Column(name = "name_en", nullable = false)
    private String nameEn;

    @Column(name = "name_my", nullable = false)
    private String nameMy;

    @Column(name = "description_en", nullable = false)
    private String descriptionEn;

    @Column(name = "description_my", nullable = false)
    private String descriptionMy;

    @Column(nullable = false)
    private String brand;

    @Column(name = "shipping_guarantee", nullable = false)
    @Builder.Default
    private String shippingGuarantee = "Yangon 1-2 Days | Mandalay & Nationwide 2-4 Days";

    @Column(name = "base_price_mmk", nullable = false)
    private long basePriceMmk;

    @Column(name = "sale_price_mmk")
    private Long salePriceMmk;

    @Builder.Default
    private boolean featured = false;

    @Column(name = "best_seller")
    @Builder.Default
    private boolean bestSeller = false;

    @Column(name = "new_arrival")
    @Builder.Default
    private boolean newArrival = false;

    @Column(name = "rating_avg", nullable = false)
    @Builder.Default
    private BigDecimal ratingAvg = BigDecimal.ZERO;

    @Column(name = "review_count", nullable = false)
    @Builder.Default
    private int reviewCount = 0;

    @Column(name = "sold_count", nullable = false)
    @Builder.Default
    private int soldCount = 0;

    @Builder.Default
    private boolean active = true;

    @OneToMany(mappedBy = "product", cascade = CascadeType.ALL, orphanRemoval = true)
    @Builder.Default
    private List<ProductVariant> variants = new ArrayList<>();

    @Column(name = "created_at", nullable = false, updatable = false)
    @Builder.Default
    private Instant createdAt = Instant.now();

    public long effectivePriceMmk() {
        return salePriceMmk != null && salePriceMmk > 0 ? salePriceMmk : basePriceMmk;
    }
}
