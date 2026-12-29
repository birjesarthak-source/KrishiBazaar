package com.agribazaar.auth;

import com.agribazaar.auth.dto.*;
import com.agribazaar.common.BadRequestException;
import com.agribazaar.common.DocumentValidationService;
import com.agribazaar.common.FileStorageService;
import com.agribazaar.common.ResourceNotFoundException;
import com.agribazaar.config.JwtUtil;
import com.agribazaar.config.SupabaseJwtService;
import com.agribazaar.crop.CropListingRepository;
import com.agribazaar.customer.Customer;
import com.agribazaar.customer.CustomerRepository;
import com.agribazaar.farmer.Farmer;
import com.agribazaar.farmer.FarmerDocument;
import com.agribazaar.farmer.FarmerDocumentRepository;
import com.agribazaar.farmer.FarmerRepository;
import com.agribazaar.order.EnquiryRepository;
import com.agribazaar.order.OrderRepository;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

/**
 * Handles registration (Farmer & Customer), Supabase Auth Email OTP profile sync,
 * legacy password authentication, password reset, and landing-page statistics.
 */
@Service
public class AuthService {

    private final UserRepository userRepository;
    private final FarmerRepository farmerRepository;
    private final CustomerRepository customerRepository;
    private final FarmerDocumentRepository documentRepository;
    private final CropListingRepository cropListingRepository;
    private final OrderRepository orderRepository;
    private final EnquiryRepository enquiryRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final FileStorageService fileStorageService;
    private final DocumentValidationService documentValidationService;

    public AuthService(
            UserRepository userRepository,
            FarmerRepository farmerRepository,
            CustomerRepository customerRepository,
            FarmerDocumentRepository documentRepository,
            CropListingRepository cropListingRepository,
            OrderRepository orderRepository,
            EnquiryRepository enquiryRepository,
            PasswordEncoder passwordEncoder,
            JwtUtil jwtUtil,
            FileStorageService fileStorageService,
            DocumentValidationService documentValidationService
    ) {
        this.userRepository = userRepository;
        this.farmerRepository = farmerRepository;
        this.customerRepository = customerRepository;
        this.documentRepository = documentRepository;
        this.cropListingRepository = cropListingRepository;
        this.orderRepository = orderRepository;
        this.enquiryRepository = enquiryRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
        this.fileStorageService = fileStorageService;
        this.documentValidationService = documentValidationService;
    }

    @Transactional
    public AuthResponse registerFarmer(
            RegisterFarmerRequest req,
            MultipartFile supportingDocument,
            MultipartFile profilePhoto
    ) {
        return registerFarmerInternal(req, supportingDocument, profilePhoto, null);
    }

    /**
     * Completes Farmer registration after Supabase Auth confirms Email OTP verification.
     * Identity (supabaseUserId & email) comes exclusively from the validated Supabase JWT.
     */
    @Transactional
    public AuthResponse syncSupabaseFarmer(
            SupabaseJwtService.VerifiedSupabaseUser supabaseUser,
            RegisterFarmerRequest req,
            MultipartFile supportingDocument,
            MultipartFile profilePhoto
    ) {
        requireVerifiedSupabaseUser(supabaseUser);

        var existingOpt = userRepository.findBySupabaseUserId(supabaseUser.supabaseUserId())
                .or(() -> userRepository.findByEmailIgnoreCase(supabaseUser.email()));
        if (existingOpt.isPresent()) {
            User existing = existingOpt.get();
            linkSupabaseIdentityIfMissing(existing, supabaseUser);
            return buildAuthResponseForUser(existing, null, "SUPABASE");
        }

        // Enforce authoritative email from verified Supabase token
        req.setEmail(supabaseUser.email());
        return registerFarmerInternal(req, supportingDocument, profilePhoto, supabaseUser);
    }

    private AuthResponse registerFarmerInternal(
            RegisterFarmerRequest req,
            MultipartFile supportingDocument,
            MultipartFile profilePhoto,
            SupabaseJwtService.VerifiedSupabaseUser supabaseUser
    ) {
        if (!req.getPassword().equals(req.getConfirmPassword())) {
            throw new BadRequestException("Password and confirm password do not match.");
        }
        String mobile = normalizeOptionalMobile(req.getMobileNumber());
        if (mobile != null && userRepository.existsByMobileNumber(mobile)) {
            throw new BadRequestException("A user with this mobile number already exists.");
        }

        String email = (supabaseUser != null)
                ? supabaseUser.email()
                : ((req.getEmail() != null && !req.getEmail().isBlank()) ? req.getEmail().trim().toLowerCase() : null);
        if (email == null) {
            throw new BadRequestException("Email address is required for OTP verification.");
        }
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new BadRequestException("A user with this email already exists.");
        }

        if (supportingDocument == null || supportingDocument.isEmpty()) {
            throw new BadRequestException("RTC document is mandatory. Please upload your RTC document (PDF, JPG, JPEG, or PNG, max 5 MB).");
        }
        var storedDoc = fileStorageService.storeDocument(supportingDocument);
        var validation = documentValidationService.validateRtcDocument(
                req.getFullName().trim(),
                req.getState().trim(),
                storedDoc.mimeType(),
                storedDoc.sizeBytes()
        );
        if (!validation.formatCheckPassed()) {
            throw new BadRequestException(validation.summary());
        }

        User user = new User();
        user.setFullName(req.getFullName().trim());
        user.setMobileNumber(mobile);
        user.setEmail(email);
        // Never duplicate Supabase credentials; password hash is only used for local password sign-in fallback
        String passwordSource = (supabaseUser != null)
                ? UUID.randomUUID().toString()
                : req.getPassword();
        user.setPasswordHash(passwordEncoder.encode(passwordSource));
        user.setRole(UserRole.FARMER);
        if (supabaseUser != null) {
            user.setSupabaseUserId(supabaseUser.supabaseUserId());
            user.setEmailVerified(true);
            user.setEmailVerifiedAt(Instant.now());
            user.setActive(true);
        } else {
            user.setEmailVerified(true);
            user.setEmailVerifiedAt(Instant.now());
            user.setActive(true);
        }
        user = userRepository.save(user);

        Farmer farmer = new Farmer();
        farmer.setUser(user);
        farmer.setState(req.getState().trim());
        farmer.setDistrict(req.getDistrict().trim());
        farmer.setVillage(req.getVillage().trim());
        farmer.setFarmAddress(req.getFarmAddress().trim());
        farmer.setLatitude(req.getLatitude());
        farmer.setLongitude(req.getLongitude());
        farmer.setShowExactLocation(Boolean.TRUE.equals(req.getShowExactLocation()));

        if (profilePhoto != null && !profilePhoto.isEmpty()) {
            var storedPhoto = fileStorageService.storeProfilePhoto(profilePhoto);
            farmer.setProfilePhotoUrl(storedPhoto.publicUrl());
        }

        farmer = farmerRepository.save(farmer);

        FarmerDocument doc = new FarmerDocument();
        doc.setFarmer(farmer);
        doc.setDocumentType("RTC");
        doc.setDocumentNumberMasked(validation.maskedNumber());
        doc.setFileName(storedDoc.originalName());
        doc.setFilePath(storedDoc.publicUrl());
        doc.setFileSizeBytes(storedDoc.sizeBytes());
        doc.setMimeType(storedDoc.mimeType());
        doc.setFormatCheckPassed(validation.formatCheckPassed());
        doc.setDetailsMatched(validation.detailsMatched());
        doc.setVerificationStatus(validation.verificationStatus());
        doc.setCheckSummary(validation.summary());
        documentRepository.save(doc);

        farmer.setVerificationStatus(validation.verificationStatus());
        farmer.setVerificationNotes(validation.summary());
        farmerRepository.save(farmer);

        String authProvider = (supabaseUser != null) ? "SUPABASE" : "LOCAL";
        String token = (supabaseUser != null)
                ? null
                : jwtUtil.generateToken(user.getId(), user.getRole().name(), user.getFullName());

        return new AuthResponse(
                token,
                new AuthResponse.UserSummary(
                        user.getId(),
                        farmer.getId(),
                        user.getFullName(),
                        user.getMobileNumber(),
                        user.getEmail(),
                        user.getRole().name(),
                        farmer.getState(),
                        farmer.getDistrict(),
                        farmer.getVerificationStatus(),
                        user.isEmailVerified(),
                        authProvider
                )
        );
    }

    @Transactional
    public AuthResponse registerCustomer(RegisterCustomerRequest req) {
        return registerCustomerInternal(req, null);
    }

    /**
     * Completes Customer registration after Supabase Auth confirms Email OTP verification.
     * Identity (supabaseUserId & email) comes exclusively from the validated Supabase JWT.
     */
    @Transactional
    public AuthResponse syncSupabaseCustomer(
            SupabaseJwtService.VerifiedSupabaseUser supabaseUser,
            RegisterCustomerRequest req
    ) {
        requireVerifiedSupabaseUser(supabaseUser);

        var existingOpt = userRepository.findBySupabaseUserId(supabaseUser.supabaseUserId())
                .or(() -> userRepository.findByEmailIgnoreCase(supabaseUser.email()));
        if (existingOpt.isPresent()) {
            User existing = existingOpt.get();
            linkSupabaseIdentityIfMissing(existing, supabaseUser);
            return buildAuthResponseForUser(existing, null, "SUPABASE");
        }

        req.setEmail(supabaseUser.email());
        return registerCustomerInternal(req, supabaseUser);
    }

    private AuthResponse registerCustomerInternal(
            RegisterCustomerRequest req,
            SupabaseJwtService.VerifiedSupabaseUser supabaseUser
    ) {
        if (!req.getPassword().equals(req.getConfirmPassword())) {
            throw new BadRequestException("Password and confirm password do not match.");
        }
        String mobile = normalizeOptionalMobile(req.getMobileNumber());
        if (mobile != null && userRepository.existsByMobileNumber(mobile)) {
            throw new BadRequestException("A user with this mobile number already exists.");
        }
        String email = (supabaseUser != null)
                ? supabaseUser.email()
                : ((req.getEmail() != null && !req.getEmail().isBlank()) ? req.getEmail().trim().toLowerCase() : null);
        if (email == null) {
            throw new BadRequestException("Email address is required for OTP verification.");
        }
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new BadRequestException("A user with this email already exists.");
        }

        User user = new User();
        user.setFullName(req.getFullName().trim());
        user.setMobileNumber(mobile);
        user.setEmail(email);
        String passwordSource = (supabaseUser != null)
                ? UUID.randomUUID().toString()
                : req.getPassword();
        user.setPasswordHash(passwordEncoder.encode(passwordSource));
        user.setRole(UserRole.CUSTOMER);
        if (supabaseUser != null) {
            user.setSupabaseUserId(supabaseUser.supabaseUserId());
            user.setEmailVerified(true);
            user.setEmailVerifiedAt(Instant.now());
            user.setActive(true);
        } else {
            user.setEmailVerified(true);
            user.setEmailVerifiedAt(Instant.now());
            user.setActive(true);
        }
        user = userRepository.save(user);

        Customer customer = new Customer();
        customer.setUser(user);
        customer.setAddress(req.getAddress().trim());
        customer.setState(req.getState().trim());
        customer.setDistrict(req.getDistrict().trim());
        customer = customerRepository.save(customer);

        String authProvider = (supabaseUser != null) ? "SUPABASE" : "LOCAL";
        String token = (supabaseUser != null)
                ? null
                : jwtUtil.generateToken(user.getId(), user.getRole().name(), user.getFullName());

        return new AuthResponse(
                token,
                new AuthResponse.UserSummary(
                        user.getId(),
                        customer.getId(),
                        user.getFullName(),
                        user.getMobileNumber(),
                        user.getEmail(),
                        user.getRole().name(),
                        customer.getState(),
                        customer.getDistrict(),
                        "ACTIVE",
                        user.isEmailVerified(),
                        authProvider
                )
        );
    }

    public AuthResponse.UserSummary getCurrentUserSummary(Long userId, String authProvider) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User account not found."));
        return buildAuthResponseForUser(user, null, authProvider).user();
    }

    public AuthResponse login(LoginRequest req) {
        String id = req.getIdentifier().trim();
        User user = userRepository.findByMobileNumber(id)
                .or(() -> userRepository.findByEmailIgnoreCase(id))
                .orElseThrow(() -> new BadRequestException("Invalid mobile number/email or password."));

        if (!user.isActive()) {
            throw new BadRequestException("Please verify your email address before signing in.");
        }

        if (user.getSupabaseUserId() != null
                && !user.getSupabaseUserId().isBlank()
                && !user.isEmailVerified()) {
            throw new BadRequestException("Please verify your email address before signing in.");
        }

        if (!passwordEncoder.matches(req.getPassword(), user.getPasswordHash())) {
            throw new BadRequestException("Invalid mobile number/email or password.");
        }

        String token = jwtUtil.generateToken(user.getId(), user.getRole().name(), user.getFullName());
        return buildAuthResponseForUser(user, token, "LOCAL");
    }

    public AuthResponse loginByOtp(String mobileNumber) {
        String cleanMobile = mobileNumber == null ? "" : mobileNumber.trim();
        if (!cleanMobile.matches("\\d{10}")) {
            throw new BadRequestException("Enter a valid 10-digit mobile number.");
        }
        User user = userRepository.findByMobileNumber(cleanMobile)
                .orElseThrow(() -> new BadRequestException("No account registered with this mobile number."));
        String token = jwtUtil.generateToken(user.getId(), user.getRole().name(), user.getFullName());
        return buildAuthResponseForUser(user, token, "LOCAL");
    }

    private AuthResponse buildAuthResponseForUser(User user, String token, String authProvider) {
        if (user.getRole() == UserRole.ADMIN) {
            return new AuthResponse(
                    token,
                    new AuthResponse.UserSummary(
                            user.getId(),
                            null,
                            user.getFullName(),
                            user.getMobileNumber(),
                            user.getEmail(),
                            user.getRole().name(),
                            "Karnataka",
                            "Bengaluru",
                            "ACTIVE",
                            user.isEmailVerified(),
                            authProvider
                    )
            );
        } else if (user.getRole() == UserRole.FARMER) {
            Farmer farmer = farmerRepository.findByUserId(user.getId())
                    .orElseThrow(() -> new ResourceNotFoundException("Farmer profile missing."));
            return new AuthResponse(
                    token,
                    new AuthResponse.UserSummary(
                            user.getId(),
                            farmer.getId(),
                            user.getFullName(),
                            user.getMobileNumber(),
                            user.getEmail(),
                            user.getRole().name(),
                            farmer.getState(),
                            farmer.getDistrict(),
                            farmer.getVerificationStatus(),
                            user.isEmailVerified(),
                            authProvider
                    )
            );
        } else {
            Customer customer = customerRepository.findByUserId(user.getId())
                    .orElseThrow(() -> new ResourceNotFoundException("Customer profile missing."));
            return new AuthResponse(
                    token,
                    new AuthResponse.UserSummary(
                            user.getId(),
                            customer.getId(),
                            user.getFullName(),
                            user.getMobileNumber(),
                            user.getEmail(),
                            user.getRole().name(),
                            customer.getState(),
                            customer.getDistrict(),
                            "ACTIVE",
                            user.isEmailVerified(),
                            authProvider
                    )
            );
        }
    }

    private void requireVerifiedSupabaseUser(SupabaseJwtService.VerifiedSupabaseUser supabaseUser) {
        if (supabaseUser == null) {
            throw new BadRequestException("Valid Supabase authentication token is required.");
        }
        if (!supabaseUser.emailVerified()) {
            throw new BadRequestException("Email verification is required before completing registration.");
        }
    }

    private void linkSupabaseIdentityIfMissing(User user, SupabaseJwtService.VerifiedSupabaseUser supabaseUser) {
        boolean changed = false;
        if (user.getSupabaseUserId() == null || user.getSupabaseUserId().isBlank()) {
            user.setSupabaseUserId(supabaseUser.supabaseUserId());
            changed = true;
        }
        if (!user.isEmailVerified()) {
            user.setEmailVerified(true);
            user.setEmailVerifiedAt(Instant.now());
            changed = true;
        }
        if (changed) {
            userRepository.save(user);
        }
    }

    private String normalizeOptionalMobile(String raw) {
        if (raw == null) return null;
        String trimmed = raw.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    @Transactional
    public void forgotPassword(ForgotPasswordRequest req) {
        if (!req.getNewPassword().equals(req.getConfirmPassword())) {
            throw new BadRequestException("New password and confirm password do not match.");
        }
        User user = userRepository.findByMobileNumber(req.getMobileNumber().trim())
                .orElseThrow(() -> new ResourceNotFoundException("No account found for that mobile number."));
        user.setPasswordHash(passwordEncoder.encode(req.getNewPassword()));
        userRepository.save(user);
    }

    public Map<String, Long> getPlatformStatistics() {
        long registeredFarmers = userRepository.countByRole(UserRole.FARMER);
        long registeredCustomers = userRepository.countByRole(UserRole.CUSTOMER);
        long availableCrops = cropListingRepository.countByStatus("AVAILABLE");
        long successfulConnections = orderRepository.count() + enquiryRepository.count();
        return Map.of(
                "registeredFarmers", registeredFarmers,
                "registeredCustomers", registeredCustomers,
                "availableCrops", availableCrops,
                "successfulConnections", successfulConnections
        );
    }
}
