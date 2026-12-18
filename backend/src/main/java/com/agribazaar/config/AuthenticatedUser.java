package com.agribazaar.config;

/** Principal placed in SecurityContext for authenticated requests. */
public record AuthenticatedUser(Long userId, String role, String fullName) {
}
