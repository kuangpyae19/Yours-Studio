package com.yoursstudio.marketplace.config;

import com.yoursstudio.marketplace.domain.Role;
import com.yoursstudio.marketplace.domain.User;
import com.yoursstudio.marketplace.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
public class AdminBootstrapConfig implements CommandLineRunner {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${app.bootstrap.super-admin-username:superadmin}")
    private String superAdminUsername;

    @Value("${app.bootstrap.super-admin-password:YoursAdmin@2026}")
    private String superAdminPassword;

    @Value("${app.bootstrap.normal-admin-username:staffadmin}")
    private String normalAdminUsername;

    @Value("${app.bootstrap.normal-admin-password:StaffAdmin@2026}")
    private String normalAdminPassword;

    @Override
    public void run(String... args) {
        if (userRepository.findByUsernameIgnoreCase(superAdminUsername).isEmpty()) {
            userRepository.save(User.builder()
                    .fullName("Yours Studio Owner (Super Admin)")
                    .username(superAdminUsername)
                    .email("owner@yoursstudio.com.mm")
                    .passwordHash(passwordEncoder.encode(superAdminPassword))
                    .role(Role.SUPER_ADMIN)
                    .active(true)
                    .build());
        }
        if (userRepository.findByUsernameIgnoreCase(normalAdminUsername).isEmpty()) {
            userRepository.save(User.builder()
                    .fullName("Yours Studio Operations Admin")
                    .username(normalAdminUsername)
                    .email("staff@yoursstudio.com.mm")
                    .passwordHash(passwordEncoder.encode(normalAdminPassword))
                    .role(Role.ADMIN)
                    .active(true)
                    .build());
        }
    }
}
