package com.agribazaar.auth;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.Optional;

public interface EmailOtpVerificationRepository extends JpaRepository<EmailOtpVerification, Long> {

    Optional<EmailOtpVerification> findTopByEmailIgnoreCaseOrderByCreatedAtDesc(String email);

    long countByEmailIgnoreCaseAndCreatedAtAfter(String email, Instant after);
}
