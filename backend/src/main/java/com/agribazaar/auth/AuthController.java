package com.agribazaar.auth;

import com.agribazaar.auth.dto.*;
import com.agribazaar.common.ApiResponse;
import com.agribazaar.common.BadRequestException;
import com.agribazaar.config.AuthenticatedUser;
import com.agribazaar.config.JwtAuthenticationFilter;
import com.agribazaar.config.SupabaseJwtService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;

/** REST controller for Farmer/Customer registration, Supabase Email OTP sync, login, password reset, and public stats. */
@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final EmailOtpService emailOtpService;

    public AuthController(AuthService authService, EmailOtpService emailOtpService) {
        this.authService = authService;
        this.emailOtpService = emailOtpService;
    }

    @PostMapping(value = "/register/farmer", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<ApiResponse<AuthResponse>> registerFarmerJson(
            @Valid @RequestBody RegisterFarmerRequest req
    ) {
        AuthResponse res = authService.registerFarmer(req, null, null);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Farmer registered successfully.", res));
    }

    @PostMapping(value = "/register/farmer", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<AuthResponse>> registerFarmerMultipart(
            @Valid @ModelAttribute RegisterFarmerRequest req,
            @RequestPart(value = "document", required = false) MultipartFile document,
            @RequestPart(value = "profilePhoto", required = false) MultipartFile profilePhoto
    ) {
        AuthResponse res = authService.registerFarmer(req, document, profilePhoto);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Farmer registered successfully.", res));
    }

    @PostMapping(value = "/supabase/sync/farmer", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<AuthResponse>> syncSupabaseFarmer(
            HttpServletRequest httpRequest,
            @Valid @ModelAttribute RegisterFarmerRequest req,
            @RequestPart(value = "document", required = false) MultipartFile document,
            @RequestPart(value = "profilePhoto", required = false) MultipartFile profilePhoto
    ) {
        var supabaseUser = extractVerifiedSupabaseUser(httpRequest);
        AuthResponse res = authService.syncSupabaseFarmer(supabaseUser, req, document, profilePhoto);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Farmer account verified and synced successfully.", res));
    }

    @PostMapping("/register/customer")
    public ResponseEntity<ApiResponse<AuthResponse>> registerCustomer(
            @Valid @RequestBody RegisterCustomerRequest req
    ) {
        AuthResponse res = authService.registerCustomer(req);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Customer registered successfully.", res));
    }

    @PostMapping("/supabase/sync/customer")
    public ResponseEntity<ApiResponse<AuthResponse>> syncSupabaseCustomer(
            HttpServletRequest httpRequest,
            @Valid @RequestBody RegisterCustomerRequest req
    ) {
        var supabaseUser = extractVerifiedSupabaseUser(httpRequest);
        AuthResponse res = authService.syncSupabaseCustomer(supabaseUser, req);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Customer account verified and synced successfully.", res));
    }

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<AuthResponse.UserSummary>> me(
            HttpServletRequest httpRequest,
            @AuthenticationPrincipal AuthenticatedUser principal
    ) {
        if (principal == null) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(ApiResponse.fail("Authentication required. Please verify your email and log in."));
        }
        String provider = httpRequest.getAttribute(JwtAuthenticationFilter.SUPABASE_USER_ATTR) != null
                ? "SUPABASE"
                : "LOCAL";
        return ResponseEntity.ok(ApiResponse.ok(authService.getCurrentUserSummary(principal.userId(), provider)));
    }

    @PostMapping("/register")
    public ResponseEntity<ApiResponse<Map<String, String>>> registerAndSendOtp(
            @Valid @RequestBody RegisterCustomerRequest req
    ) {
        authService.registerCustomer(req);
        emailOtpService.sendOtp(req.getEmail(), "REGISTER");
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Account created. 6-digit OTP sent to your email.", Map.of("email", req.getEmail())));
    }

    @PostMapping("/send-otp")
    public ResponseEntity<ApiResponse<Map<String, String>>> sendOtp(@RequestBody Map<String, String> body) {
        String email = body != null ? body.get("email") : null;
        String purpose = body != null ? body.getOrDefault("purpose", "LOGIN") : "LOGIN";
        emailOtpService.sendOtp(email, purpose);
        return ResponseEntity.ok(ApiResponse.ok("6-digit OTP sent to your email.", Map.of("email", email != null ? email.trim().toLowerCase() : "")));
    }

    @PostMapping("/resend-otp")
    public ResponseEntity<ApiResponse<Map<String, String>>> resendOtp(@RequestBody Map<String, String> body) {
        String email = body != null ? body.get("email") : null;
        String purpose = body != null ? body.getOrDefault("purpose", "REGISTER") : "REGISTER";
        emailOtpService.sendOtp(email, purpose);
        return ResponseEntity.ok(ApiResponse.ok("A new 6-digit OTP has been sent to your email.", Map.of("email", email != null ? email.trim().toLowerCase() : "")));
    }

    @PostMapping("/verify-otp")
    public ResponseEntity<ApiResponse<AuthResponse>> verifyOtp(@RequestBody Map<String, String> body) {
        String email = body != null ? body.get("email") : null;
        String otp = body != null ? body.get("otp") : null;
        AuthResponse res = emailOtpService.verifyOtp(email, otp);
        return ResponseEntity.ok(ApiResponse.ok("Email verified successfully.", res));
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<AuthResponse>> login(@Valid @RequestBody LoginRequest req) {
        return ResponseEntity.ok(ApiResponse.ok("Login successful.", authService.login(req)));
    }

    @PostMapping("/login-otp")
    public ResponseEntity<ApiResponse<AuthResponse>> loginWithOtp(@RequestBody Map<String, String> body) {
        String mobileNumber = body != null ? body.get("mobileNumber") : null;
        return ResponseEntity.ok(ApiResponse.ok("OTP login successful.", authService.loginByOtp(mobileNumber)));
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<ApiResponse<Void>> forgotPassword(@Valid @RequestBody ForgotPasswordRequest req) {
        authService.forgotPassword(req);
        return ResponseEntity.ok(ApiResponse.ok("Password updated successfully. Please log in.", null));
    }

    @GetMapping("/stats")
    public ResponseEntity<ApiResponse<Map<String, Long>>> getStats() {
        return ResponseEntity.ok(ApiResponse.ok(authService.getPlatformStatistics()));
    }

    private SupabaseJwtService.VerifiedSupabaseUser extractVerifiedSupabaseUser(HttpServletRequest req) {
        Object attr = req.getAttribute(JwtAuthenticationFilter.SUPABASE_USER_ATTR);
        if (attr instanceof SupabaseJwtService.VerifiedSupabaseUser verified) {
            return verified;
        }
        throw new BadRequestException("A valid Supabase Auth Bearer token is required.");
    }
}
