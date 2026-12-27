package com.yoursstudio.marketplace.repository;

import com.yoursstudio.marketplace.domain.CancelRequest;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CancelRequestRepository extends JpaRepository<CancelRequest, UUID> {
    Optional<CancelRequest> findByOrderId(UUID orderId);
    List<CancelRequest> findAllByOrderByCreatedAtDesc();
}
