package com.yoursstudio.marketplace.controller;

import com.yoursstudio.marketplace.domain.Notification;
import com.yoursstudio.marketplace.domain.NotificationPreference;
import com.yoursstudio.marketplace.repository.NotificationPreferenceRepository;
import com.yoursstudio.marketplace.repository.NotificationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/notifications")
@RequiredArgsConstructor
public class NotificationController {

    private final NotificationRepository notificationRepository;
    private final NotificationPreferenceRepository preferenceRepository;

    @GetMapping
    public Map<String, Object> listNotifications(Authentication auth) {
        UUID userId = (UUID) auth.getPrincipal();
        boolean isAdmin = auth.getAuthorities().stream()
                .anyMatch(a -> a.getAuthority().equals("ROLE_ADMIN") || a.getAuthority().equals("ROLE_SUPER_ADMIN"));
        String allowedCenter = isAdmin ? "ADMIN" : "CUSTOMER";

        List<Notification> items = notificationRepository.findByRecipientIdOrderByCreatedAtDesc(userId).stream()
                .filter(n -> allowedCenter.equals(n.getTargetCenter()))
                .toList();
        long unreadCount = items.stream().filter(n -> !n.isRead()).count();
        return Map.of("unreadCount", unreadCount, "items", items);
    }

    @PutMapping("/{id}/read")
    public ResponseEntity<?> markRead(Authentication auth, @PathVariable UUID id) {
        UUID userId = (UUID) auth.getPrincipal();
        notificationRepository.findById(id)
                .filter(n -> n.getRecipientId().equals(userId))
                .ifPresent(n -> {
                    n.setRead(true);
                    notificationRepository.save(n);
                });
        return ResponseEntity.ok(Map.of("status", "ok"));
    }

    @GetMapping("/preferences")
    public NotificationPreference getPreferences(Authentication auth) {
        UUID userId = (UUID) auth.getPrincipal();
        return preferenceRepository.findById(userId)
                .orElseGet(() -> NotificationPreference.builder().userId(userId).build());
    }

    @PutMapping("/preferences")
    public NotificationPreference updatePreferences(
            Authentication auth,
            @RequestBody NotificationPreference updated
    ) {
        UUID userId = (UUID) auth.getPrincipal();
        updated.setUserId(userId);
        updated.setUpdatedAt(Instant.now());
        return preferenceRepository.save(updated);
    }
}
