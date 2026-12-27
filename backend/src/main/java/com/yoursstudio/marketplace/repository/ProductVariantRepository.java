package com.yoursstudio.marketplace.repository;

import com.yoursstudio.marketplace.domain.ProductVariant;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.UUID;

public interface ProductVariantRepository extends JpaRepository<ProductVariant, UUID> {
    @Query("SELECT v FROM ProductVariant v WHERE v.stockQty <= v.lowStockThreshold")
    List<ProductVariant> findLowStockVariants();
}
