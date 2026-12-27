package com.yoursstudio.marketplace.security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.stereotype.Service;

/**
 * Cryptographically verifies Google OAuth 2.0 ID Tokens and Telegram OpenID Connect (OIDC) ID Tokens
 * against official provider JWKS endpoints, keyed strictly on the immutable provider 'sub' claim.
 */
@Service
public class OAuthIdentityVerifier {

    public record VerifiedIdentity(
            String provider,
            String providerSub,
            String fullName,
            String email,
            String username,
            String avatarUrl,
            String phone
    ) {}

    private final JwtDecoder googleDecoder;
    private final JwtDecoder telegramDecoder;
    private final String googleClientId;
    private final String telegramClientId;

    public OAuthIdentityVerifier(
            @Value("${app.oauth.google.jwks-uri}") String googleJwksUri,
            @Value("${app.oauth.google.client-id}") String googleClientId,
            @Value("${app.oauth.telegram.jwks-uri}") String telegramJwksUri,
            @Value("${app.oauth.telegram.client-id}") String telegramClientId
    ) {
        this.googleDecoder = NimbusJwtDecoder.withJwkSetUri(googleJwksUri).build();
        this.telegramDecoder = NimbusJwtDecoder.withJwkSetUri(telegramJwksUri).build();
        this.googleClientId = googleClientId;
        this.telegramClientId = telegramClientId;
    }

    public VerifiedIdentity verifyGoogleIdToken(String idToken) {
        Jwt jwt = googleDecoder.decode(idToken);
        if (!jwt.getAudience().contains(googleClientId)) {
            throw new IllegalArgumentException("Invalid Google ID token audience");
        }
        String sub = jwt.getSubject(); // Unique Google provider identity (never rely solely on email)
        String name = jwt.getClaimAsString("name");
        String email = jwt.getClaimAsString("email");
        String picture = jwt.getClaimAsString("picture");
        return new VerifiedIdentity("GOOGLE", sub, name != null ? name : "Yours Shopper", email, null, picture, null);
    }

    public VerifiedIdentity verifyTelegramOidcIdToken(String idToken) {
        Jwt jwt = telegramDecoder.decode(idToken);
        if (!"https://oauth.telegram.org".equals(jwt.getIssuer().toString())
                || !jwt.getAudience().contains(telegramClientId)) {
            throw new IllegalArgumentException("Invalid Telegram OIDC ID token");
        }
        String telegramUserId = jwt.getSubject();
        String name = jwt.getClaimAsString("name");
        String username = jwt.getClaimAsString("preferred_username");
        String picture = jwt.getClaimAsString("picture");
        String phone = jwt.getClaimAsString("phone_number");
        // Note: Telegram OIDC does not automatically return email; customer can bind email separately.
        return new VerifiedIdentity(
                "TELEGRAM",
                telegramUserId,
                name != null ? name : (username != null ? username : "Telegram User"),
                null,
                username,
                picture,
                phone
        );
    }
}
