package com.yoursstudio.marketplace.repository;

import com.yoursstudio.marketplace.domain.Role;
import com.yoursstudio.marketplace.domain.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface UserRepository extends JpaRepository<User, UUID> {
    Optional<User> findByEmailIgnoreCase(String email);
    Optional<User> findByUsernameIgnoreCase(String username);
    List<User> findByRole(Role role);
}
