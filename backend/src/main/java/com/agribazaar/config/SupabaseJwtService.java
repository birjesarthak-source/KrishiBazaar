package com.agribazaar.config;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwsHeader;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.LocatorAdapter;
import io.jsonwebtoken.security.Keys;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.math.BigInteger;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.security.AlgorithmParameters;
import java.security.Key;
import java.security.KeyFactory;
import java.security.PublicKey;
import java.security.spec.ECGenParameterSpec;
import java.security.spec.ECParameterSpec;
import java.security.spec.ECPoint;
import java.security.spec.ECPublicKeySpec;
import java.security.spec.RSAPublicKeySpec;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Validates Supabase Auth JWT access tokens without adding external dependencies.
 * Supports both:
 *  - Modern asymmetric Supabase signing keys (ES256 / RS256) fetched from {SUPABASE_URL}/auth/v1/.well-known/jwks.json
 *  - Legacy symmetric HS256 JWT secrets configured via SUPABASE_JWT_SECRET
 *
 * Raw tokens and OTP values are never logged.
 */
@Service
public class SupabaseJwtService {

    private static final Logger log = LoggerFactory.getLogger(SupabaseJwtService.class);
    private static final Duration JWKS_CACHE_TTL = Duration.ofHours(1);

    private final String supabaseUrl;
    private final String expectedIssuer;
    private final SecretKey hmacKey;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    private final Map<String, PublicKey> jwksCache = new ConcurrentHashMap<>();
    private volatile Instant jwksLastFetched = Instant.EPOCH;

    public SupabaseJwtService(
            @Value("${app.supabase.url:}") String supabaseUrl,
            @Value("${app.supabase.jwt-secret:}") String jwtSecret,
            ObjectMapper objectMapper
    ) {
        String cleanUrl = supabaseUrl == null ? "" : supabaseUrl.trim().replaceAll("/+$", "");
        this.supabaseUrl = cleanUrl;
        this.expectedIssuer = cleanUrl.isEmpty() ? "" : cleanUrl + "/auth/v1";
        this.hmacKey = (jwtSecret != null && jwtSecret.trim().length() >= 32)
                ? Keys.hmacShaKeyFor(jwtSecret.trim().getBytes(StandardCharsets.UTF_8))
                : null;
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(5))
                .build();
    }

    public boolean isConfigured() {
        return !supabaseUrl.isEmpty() || hmacKey != null;
    }

    /**
     * Parses and cryptographically validates a Supabase Auth JWT.
     * Returns null if Supabase is not configured or if the token is not a valid Supabase token.
     */
    public VerifiedSupabaseUser parseAndVerify(String token) {
        if (!isConfigured() || token == null || token.isBlank()) {
            return null;
        }
        try {
            Claims claims = Jwts.parser()
                    .keyLocator(new LocatorAdapter<>() {
                        @Override
                        protected Key locate(JwsHeader header) {
                            String alg = header.getAlgorithm();
                            if ("HS256".equalsIgnoreCase(alg)) {
                                return hmacKey;
                            }
                            if ("ES256".equalsIgnoreCase(alg) || "RS256".equalsIgnoreCase(alg)) {
                                return resolvePublicKey(header.getKeyId());
                            }
                            return null;
                        }
                    })
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();

            String iss = claims.getIssuer();
            if (!expectedIssuer.isEmpty() && !expectedIssuer.equals(iss)) {
                return null;
            }
            if (expectedIssuer.isEmpty() && (iss == null || !iss.contains("/auth/v1"))) {
                return null;
            }

            String sub = claims.getSubject();
            String email = claims.get("email", String.class);
            if (sub == null || sub.isBlank() || email == null || email.isBlank()) {
                return null;
            }

            boolean emailVerified = isEmailVerifiedClaim(claims);
            String fullName = null;
            Object userMetaObj = claims.get("user_metadata");
            if (userMetaObj instanceof Map<?, ?> meta) {
                Object nameVal = meta.get("full_name");
                if (nameVal instanceof String s && !s.isBlank()) {
                    fullName = s.trim();
                }
            }

            return new VerifiedSupabaseUser(sub.trim(), email.trim().toLowerCase(), emailVerified, fullName);
        } catch (Exception ex) {
            log.warn("Supabase JWT verification failed: {}", ex.getMessage());
            return null;
        }
    }

    private boolean isEmailVerifiedClaim(Claims claims) {
        Object userMetaObj = claims.get("user_metadata");
        if (userMetaObj instanceof Map<?, ?> meta) {
            Object verified = meta.get("email_verified");
            if (verified instanceof Boolean b) {
                return b;
            }
        }
        Object directVerified = claims.get("email_verified");
        if (directVerified instanceof Boolean b) {
            return b;
        }
        Object emailConfirmedAt = claims.get("email_confirmed_at");
        return emailConfirmedAt != null
                && !emailConfirmedAt.toString().isBlank();
    }

    private PublicKey resolvePublicKey(String kid) {
        if (supabaseUrl.isEmpty() || kid == null || kid.isBlank()) {
            return null;
        }
        if (jwksCache.isEmpty() || Duration.between(jwksLastFetched, Instant.now()).compareTo(JWKS_CACHE_TTL) > 0) {
            refreshJwks();
        }
        PublicKey key = jwksCache.get(kid);
        if (key == null) {
            refreshJwks();
            key = jwksCache.get(kid);
        }
        return key;
    }

    private synchronized void refreshJwks() {
        if (supabaseUrl.isEmpty()) return;
        try {
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(expectedIssuer + "/.well-known/jwks.json"))
                    .timeout(Duration.ofSeconds(6))
                    .GET()
                    .build();
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() != 200) {
                log.warn("Failed to fetch Supabase JWKS (status {}).", response.statusCode());
                return;
            }
            JsonNode root = objectMapper.readTree(response.body());
            JsonNode keys = root.path("keys");
            if (!keys.isArray()) return;

            Map<String, PublicKey> refreshed = new ConcurrentHashMap<>();
            for (JsonNode k : keys) {
                String kid = k.path("kid").asText("");
                String kty = k.path("kty").asText("");
                if (kid.isEmpty()) continue;

                PublicKey pub = switch (kty) {
                    case "EC" -> parseEcPublicKey(k);
                    case "RSA" -> parseRsaPublicKey(k);
                    default -> null;
                };
                if (pub != null) {
                    refreshed.put(kid, pub);
                }
            }
            if (!refreshed.isEmpty()) {
                jwksCache.clear();
                jwksCache.putAll(refreshed);
                jwksLastFetched = Instant.now();
            }
        } catch (Exception ex) {
            log.warn("Error refreshing Supabase JWKS: {}", ex.getMessage());
        }
    }

    private PublicKey parseEcPublicKey(JsonNode k) throws Exception {
        String crv = k.path("crv").asText("");
        if (!"P-256".equals(crv)) return null;
        byte[] xBytes = Base64.getUrlDecoder().decode(k.path("x").asText());
        byte[] yBytes = Base64.getUrlDecoder().decode(k.path("y").asText());

        ECPoint point = new ECPoint(new BigInteger(1, xBytes), new BigInteger(1, yBytes));
        AlgorithmParameters params = AlgorithmParameters.getInstance("EC");
        params.init(new ECGenParameterSpec("secp256r1"));
        ECParameterSpec ecSpec = params.getParameterSpec(ECParameterSpec.class);
        return KeyFactory.getInstance("EC").generatePublic(new ECPublicKeySpec(point, ecSpec));
    }

    private PublicKey parseRsaPublicKey(JsonNode k) throws Exception {
        byte[] nBytes = Base64.getUrlDecoder().decode(k.path("n").asText());
        byte[] eBytes = Base64.getUrlDecoder().decode(k.path("e").asText());
        RSAPublicKeySpec spec = new RSAPublicKeySpec(new BigInteger(1, nBytes), new BigInteger(1, eBytes));
        return KeyFactory.getInstance("RSA").generatePublic(spec);
    }

    public record VerifiedSupabaseUser(
            String supabaseUserId,
            String email,
            boolean emailVerified,
            String fullName
    ) {}
}
