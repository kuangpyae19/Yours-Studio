package com.yoursstudio.marketplace.repository;

import com.yoursstudio.marketplace.domain.AdminActivityLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface AdminActivityLogRepository extends JpaRepository<AdminActivityLog, UUID> {
    List<AdminActivityLog> findTop100ByOrderByCreatedAtDesc();
}
