package com.yoursstudio.marketplace.service;

import com.yoursstudio.marketplace.domain.AdminActivityLog;
import com.yoursstudio.marketplace.domain.User;
import com.yoursstudio.marketplace.repository.AdminActivityLogRepository;
import com.yoursstudio.marketplace.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class AdminAuditService {

    private final AdminActivityLogRepository logRepository;
    private final UserRepository userRepository;

    public void record(UUID actorId, String action, String entityType, String entityId, String details) {
        User actor = userRepository.findById(actorId).orElse(null);
        logRepository.save(AdminActivityLog.builder()
                .actorId(actorId)
                .actorRole(actor != null ? actor.getRole().name() : "ADMIN")
                .actorName(actor != null ? actor.getFullName() : "System Admin")
                .action(action)
                .entityType(entityType)
                .entityId(entityId)
                .details(details)
                .build());
    }

    public List<AdminActivityLog> recentLogs() {
        return logRepository.findTop100ByOrderByCreatedAtDesc();
    }
}
