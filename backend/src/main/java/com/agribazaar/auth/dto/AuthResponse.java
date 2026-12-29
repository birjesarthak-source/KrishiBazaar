package com.agribazaar.auth.dto;

/** Returned after successful registration or login. Never includes password hashes. */
public record AuthResponse(
        String token,
        UserSummary user
) {
    public record UserSummary(
            Long id,
            Long profileId,
            String fullName,
            String mobileNumber,
            String email,
            String role,
            String state,
            String district,
            String verificationStatus,
            boolean emailVerified,
            String authProvider
    ) {}
}
