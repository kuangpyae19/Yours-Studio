package com.yoursstudio.marketplace.controller;

import com.yoursstudio.marketplace.domain.AdminActivityLog;
import com.yoursstudio.marketplace.domain.Role;
import com.yoursstudio.marketplace.domain.User;
import com.yoursstudio.marketplace.repository.UserRepository;
import com.yoursstudio.marketplace.service.AdminAuditService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Super Admin (Store Owner) exclusive controls:
 * - Create Normal Admin accounts with username & password
 * - Manage Normal Admin staff accounts
 * - Inspect immutable Admin Activity Audit Logs ("who changed what")
 */
@RestController
@RequestMapping("/api/v1/super-admin")
@RequiredArgsConstructor
public class SuperAdminController {

    public record CreateNormalAdminRequest(String fullName, String username, String email, String password) {}

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final AdminAuditService auditService;

    @PostMapping("/admins")
    @Transactional
    public ResponseEntity<?> createNormalAdmin(
            Authentication auth,
            @RequestBody CreateNormalAdminRequest req
    ) {
        UUID superAdminId = (UUID) auth.getPrincipal();
        if (userRepository.findByUsernameIgnoreCase(req.username()).isPresent()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Admin username already exists"));
        }
        User admin = userRepository.save(User.builder()
                .fullName(req.fullName())
                .username(req.username().trim().toLowerCase())
                .email(req.email() != null && !req.email().isBlank() ? req.email().trim().toLowerCase() : null)
                .passwordHash(passwordEncoder.encode(req.password()))
                .role(Role.ADMIN)
                .active(true)
                .build());

        auditService.record(superAdminId, "CREATE_NORMAL_ADMIN", "USER", admin.getUsername(),
                "Created Normal Admin account @" + admin.getUsername() + " (" + admin.getFullName() + ")");

        return ResponseEntity.ok(Map.of(
                "id", admin.getId(),
                "username", admin.getUsername(),
                "fullName", admin.getFullName(),
                "role", admin.getRole().name()
        ));
    }

    @GetMapping("/admins")
    public List<User> listAdmins() {
        return userRepository.findByRole(Role.ADMIN);
    }

    @GetMapping("/audit-logs")
    public List<AdminActivityLog> getAuditLogs() {
        return auditService.recentLogs();
    }
}
