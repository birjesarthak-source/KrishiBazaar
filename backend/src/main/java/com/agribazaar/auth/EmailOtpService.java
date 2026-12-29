package com.agribazaar.auth;

import com.agribazaar.auth.dto.AuthResponse;
import com.agribazaar.common.BadRequestException;
import com.agribazaar.config.JwtUtil;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;

/**
 * Generates, hashes, rate-limits, and verifies 6-digit Email OTPs in Spring Boot.
 */
@Service
public class EmailOtpService {

    private static final int OTP_EXPIRY_MINUTES = 5;
    private static final int RESEND_COOLDOWN_SECONDS = 60;
    private static final int MAX_ATTEMPTS = 5;
    private static final int MAX_SENDS_PER_15_MIN = 5;

    private final SecureRandom secureRandom = new SecureRandom();
    private final EmailOtpVerificationRepository otpRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final BrevoEmailService brevoEmailService;
    private final JwtUtil jwtUtil;
    private final AuthService authService;

    public EmailOtpService(
            EmailOtpVerificationRepository otpRepository,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            BrevoEmailService brevoEmailService,
            JwtUtil jwtUtil,
            AuthService authService
    ) {
        this.otpRepository = otpRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.brevoEmailService = brevoEmailService;
        this.jwtUtil = jwtUtil;
        this.authService = authService;
    }

    @Transactional
    public void sendOtp(String rawEmail, String purpose) {
        String email = normalizeEmail(rawEmail);
        String normalizedPurpose = (purpose != null && !purpose.isBlank()) ? purpose.trim().toUpperCase() : "REGISTER";
        if ("LOGIN".equals(normalizedPurpose) && !userRepository.existsByEmailIgnoreCase(email)) {
            throw new BadRequestException("No KrishiBazaar account found for this email. Please register first.");
        }
        Instant now = Instant.now();

        long recentCount = otpRepository.countByEmailIgnoreCaseAndCreatedAtAfter(
                email, now.minus(Duration.ofMinutes(15)));
        if (recentCount >= MAX_SENDS_PER_15_MIN) {
            throw new BadRequestException("Too many OTP requests. Please wait 15 minutes before trying again.");
        }

        otpRepository.findTopByEmailIgnoreCaseOrderByCreatedAtDesc(email).ifPresent(latest -> {
            long secondsSinceLast = Duration.between(latest.getLastSentAt(), now).getSeconds();
            if (!latest.isVerified() && secondsSinceLast < RESEND_COOLDOWN_SECONDS) {
                long remaining = RESEND_COOLDOWN_SECONDS - secondsSinceLast;
                throw new BadRequestException("Please wait " + remaining + " seconds before requesting a new OTP.");
            }
        });

        String otpCode = String.format("%06d", secureRandom.nextInt(1_000_000));
        EmailOtpVerification record = new EmailOtpVerification();
        record.setEmail(email);
        record.setOtpHash(passwordEncoder.encode(otpCode));
        record.setPurpose(normalizedPurpose);
        record.setExpiresAt(now.plus(Duration.ofMinutes(OTP_EXPIRY_MINUTES)));
        record.setVerified(false);
        record.setAttemptCount(0);
        record.setLastSentAt(now);
        otpRepository.save(record);

        brevoEmailService.sendOtpEmail(email, otpCode);
    }

    @Transactional(noRollbackFor = BadRequestException.class)
    public AuthResponse verifyOtp(String rawEmail, String rawOtp) {
        String email = normalizeEmail(rawEmail);
        String otp = rawOtp != null ? rawOtp.trim() : "";
        if (!otp.matches("^\\d{6}$")) {
            throw new BadRequestException("Please enter a valid 6-digit verification code.");
        }

        EmailOtpVerification record = otpRepository.findTopByEmailIgnoreCaseOrderByCreatedAtDesc(email)
                .orElseThrow(() -> new BadRequestException("No OTP request found for this email. Please request a new code."));

        if (record.isVerified()) {
            throw new BadRequestException("This verification code has already been used. Please request a new OTP.");
        }
        if (Instant.now().isAfter(record.getExpiresAt())) {
            throw new BadRequestException("This verification code has expired. Please request a new OTP.");
        }
        if (record.getAttemptCount() >= MAX_ATTEMPTS) {
            throw new BadRequestException("Maximum verification attempts exceeded. Please request a new OTP.");
        }

        record.setAttemptCount(record.getAttemptCount() + 1);
        if (!passwordEncoder.matches(otp, record.getOtpHash())) {
            otpRepository.save(record);
            throw new BadRequestException("Invalid 6-digit verification code. Please try again.");
        }

        record.setVerified(true);
        otpRepository.save(record);

        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new BadRequestException("No KrishiBazaar account found for this email. Please register first."));

        user.setEmailVerified(true);
        user.setEmailVerifiedAt(Instant.now());
        user.setActive(true);
        userRepository.save(user);

        String token = jwtUtil.generateToken(user.getId(), user.getRole().name(), user.getFullName());
        AuthResponse.UserSummary summary = authService.getCurrentUserSummary(user.getId(), "LOCAL");
        return new AuthResponse(token, summary);
    }

    private String normalizeEmail(String email) {
        if (email == null || !email.trim().matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]{2,}$")) {
            throw new BadRequestException("Please enter a valid email address.");
        }
        return email.trim().toLowerCase();
    }
}
