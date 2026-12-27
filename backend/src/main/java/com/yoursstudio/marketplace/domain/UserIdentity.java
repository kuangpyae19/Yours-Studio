package com.yoursstudio.marketplace.domain;

import jakarta.persistence.*;
import lombok.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "user_identities", uniqueConstraints = {
    @UniqueConstraint(columnNames = {"provider", "provider_sub"})
})
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class UserIdentity {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(nullable = false)
    private String provider; // GOOGLE | TELEGRAM

    @Column(name = "provider_sub", nullable = false)
    private String providerSub; // Unique Google 'sub' or Telegram User ID

    @Column(name = "provider_username")
    private String providerUsername;

    @Column(name = "provider_email")
    private String providerEmail;

    @Column(name = "linked_at", nullable = false)
    @Builder.Default
    private Instant linkedAt = Instant.now();
}
