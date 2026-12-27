package com.yoursstudio.marketplace.controller;

import com.yoursstudio.marketplace.domain.Role;
import com.yoursstudio.marketplace.domain.User;
import com.yoursstudio.marketplace.domain.UserIdentity;
import com.yoursstudio.marketplace.repository.UserIdentityRepository;
import com.yoursstudio.marketplace.repository.UserRepository;
import com.yoursstudio.marketplace.security.JwtService;
import com.yoursstudio.marketplace.security.OAuthIdentityVerifier;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {

    public record TokenRequest(String idToken) {}
    public record EmailRegisterRequest(String fullName, String email, String password, String phone) {}
    public record LoginRequest(String identifier, String password) {}
    public record BindEmailRequest(String email) {}

    private final UserRepository userRepository;
    private final UserIdentityRepository identityRepository;
    private final OAuthIdentityVerifier oauthVerifier;
    private final JwtService jwtService;
    private final PasswordEncoder passwordEncoder;

    @PostMapping("/google")
    @Transactional
    public ResponseEntity<?> loginWithGoogle(@RequestBody TokenRequest req) {
        var verified = oauthVerifier.verifyGoogleIdToken(req.idToken());
        User user = resolveOrCreateOAuthCustomer(verified, false);
        return ResponseEntity.ok(buildAuthPayload(user));
    }

    @PostMapping("/telegram")
    @Transactional
    public ResponseEntity<?> loginWithTelegram(@RequestBody TokenRequest req) {
        var verified = oauthVerifier.verifyTelegramOidcIdToken(req.idToken());
        User user = resolveOrCreateOAuthCustomer(verified, true);
        return ResponseEntity.ok(buildAuthPayload(user));
    }

    @PostMapping("/register")
    @Transactional
    public ResponseEntity<?> registerWithEmail(@RequestBody EmailRegisterRequest req) {
        if (userRepository.findByEmailIgnoreCase(req.email()).isPresent()) {
            return ResponseEntity.badRequest().body(Map.of("error", "Email is already registered"));
        }
        User user = userRepository.save(User.builder()
                .fullName(req.fullName())
                .email(req.email().trim().toLowerCase())
                .passwordHash(passwordEncoder.encode(req.password()))
                .phone(req.phone())
                .role(Role.CUSTOMER)
                .build());
        return ResponseEntity.ok(buildAuthPayload(user));
    }

    @PostMapping("/login")
    public ResponseEntity<?> loginWithCredentials(@RequestBody LoginRequest req) {
        User user = userRepository.findByEmailIgnoreCase(req.identifier())
                .or(() -> userRepository.findByUsernameIgnoreCase(req.identifier()))
                .orElse(null);

        if (user == null || user.getPasswordHash() == null
                || !passwordEncoder.matches(req.password(), user.getPasswordHash())) {
            return ResponseEntity.status(401).body(Map.of("error", "Invalid email/username or password"));
        }
        return ResponseEntity.ok(buildAuthPayload(user));
    }

    @PostMapping("/bind-email")
    @Transactional
    public ResponseEntity<?> bindEmailForTelegramAccount(
            Authentication auth,
            @RequestBody BindEmailRequest req
    ) {
        UUID userId = (UUID) auth.getPrincipal();
        User user = userRepository.findById(userId).orElseThrow();
        user.setEmail(req.email().trim().toLowerCase());
        user.setNeedsEmailBinding(false);
        userRepository.save(user);
        return ResponseEntity.ok(buildAuthPayload(user));
    }

    private User resolveOrCreateOAuthCustomer(OAuthIdentityVerifier.VerifiedIdentity verified, boolean isTelegram) {
        return identityRepository.findByProviderAndProviderSub(verified.provider(), verified.providerSub())
                .map(UserIdentity::getUser)
                .orElseGet(() -> {
                    User created = userRepository.save(User.builder()
                            .fullName(verified.fullName())
                            .email(verified.email())
                            .avatarUrl(verified.avatarUrl())
                            .phone(verified.phone())
                            .role(Role.CUSTOMER)
                            .needsEmailBinding(isTelegram && verified.email() == null)
                            .build());
                    identityRepository.save(UserIdentity.builder()
                            .user(created)
                            .provider(verified.provider())
                            .providerSub(verified.providerSub())
                            .providerUsername(verified.username())
                            .providerEmail(verified.email())
                            .build());
                    return created;
                });
    }

    private Map<String, Object> buildAuthPayload(User user) {
        return Map.of(
                "accessToken", jwtService.generateToken(user),
                "user", Map.of(
                        "id", user.getId(),
                        "fullName", user.getFullName(),
                        "email", user.getEmail() != null ? user.getEmail() : "",
                        "username", user.getUsername() != null ? user.getUsername() : "",
                        "role", user.getRole().name(),
                        "avatarUrl", user.getAvatarUrl() != null ? user.getAvatarUrl() : "",
                        "needsEmailBinding", user.isNeedsEmailBinding()
                )
        );
    }
}
