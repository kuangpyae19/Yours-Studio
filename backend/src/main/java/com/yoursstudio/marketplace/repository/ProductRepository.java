package com.yoursstudio.marketplace.repository;

import com.yoursstudio.marketplace.domain.Product;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ProductRepository extends JpaRepository<Product, UUID> {
    Optional<Product> findBySlug(String slug);
    List<Product> findBySellerId(UUID sellerId);
    List<Product> findByActiveTrueOrderByCreatedAtDesc();
}
