package com.yoursstudio.marketplace.repository;

import com.yoursstudio.marketplace.domain.Seller;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface SellerRepository extends JpaRepository<Seller, UUID> {
    Optional<Seller> findByOwnerId(UUID ownerUserId);
    Optional<Seller> findBySlug(String slug);
}
