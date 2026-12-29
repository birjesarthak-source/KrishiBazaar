package com.agribazaar.auth;

import com.agribazaar.auth.dto.*;
import com.agribazaar.common.BadRequestException;
import com.agribazaar.common.DocumentValidationService;
import com.agribazaar.common.FileStorageService;
import com.agribazaar.common.ResourceNotFoundException;
import com.agribazaar.config.JwtUtil;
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

import java.util.Map;

/**
 * Handles registration (Farmer & Customer), password authentication, password reset,
 * and platform landing-page statistics from live MySQL tables.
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
        if (!req.getPassword().equals(req.getConfirmPassword())) {
            throw new BadRequestException("Password and confirm password do not match.");
        }
        String mobile = req.getMobileNumber().trim();
        if (userRepository.existsByMobileNumber(mobile)) {
            throw new BadRequestException("A user with this mobile number already exists.");
        }
        String email = (req.getEmail() != null && !req.getEmail().isBlank()) ? req.getEmail().trim() : null;
        if (email != null && userRepository.existsByEmailIgnoreCase(email)) {
            throw new BadRequestException("A user with this email already exists.");
        }

        User user = new User();
        user.setFullName(req.getFullName().trim());
        user.setMobileNumber(mobile);
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(req.getPassword()));
        user.setRole(UserRole.FARMER);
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

        if (supportingDocument != null && !supportingDocument.isEmpty()) {
            var storedDoc = fileStorageService.storeDocument(supportingDocument);
            var validation = documentValidationService.validateSupportingDocument(
                    req.getDocumentType(),
                    req.getDocumentNumber(),
                    user.getFullName(),
                    farmer.getState(),
                    storedDoc.mimeType(),
                    storedDoc.sizeBytes()
            );

            FarmerDocument doc = new FarmerDocument();
            doc.setFarmer(farmer);
            doc.setDocumentType(req.getDocumentType() != null ? req.getDocumentType() : "FARMER_ID");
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
        }

        String token = jwtUtil.generateToken(user.getId(), user.getRole().name(), user.getFullName());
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
                        farmer.getVerificationStatus()
                )
        );
    }

    @Transactional
    public AuthResponse registerCustomer(RegisterCustomerRequest req) {
        if (!req.getPassword().equals(req.getConfirmPassword())) {
            throw new BadRequestException("Password and confirm password do not match.");
        }
        String mobile = req.getMobileNumber().trim();
        if (userRepository.existsByMobileNumber(mobile)) {
            throw new BadRequestException("A user with this mobile number already exists.");
        }
        String email = req.getEmail().trim();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new BadRequestException("A user with this email already exists.");
        }

        User user = new User();
        user.setFullName(req.getFullName().trim());
        user.setMobileNumber(mobile);
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(req.getPassword()));
        user.setRole(UserRole.CUSTOMER);
        user = userRepository.save(user);

        Customer customer = new Customer();
        customer.setUser(user);
        customer.setAddress(req.getAddress().trim());
        customer.setState(req.getState().trim());
        customer.setDistrict(req.getDistrict().trim());
        customer = customerRepository.save(customer);

        String token = jwtUtil.generateToken(user.getId(), user.getRole().name(), user.getFullName());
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
                        "ACTIVE"
                )
        );
    }

    public AuthResponse login(LoginRequest req) {
        String id = req.getIdentifier().trim();
        User user = userRepository.findByMobileNumber(id)
                .or(() -> userRepository.findByEmailIgnoreCase(id))
                .orElseThrow(() -> new BadRequestException("Invalid mobile number/email or password."));

        if (!passwordEncoder.matches(req.getPassword(), user.getPasswordHash())) {
            throw new BadRequestException("Invalid mobile number/email or password.");
        }

        return buildAuthResponse(user);
    }

    public AuthResponse loginByOtp(String mobileNumber) {
        String cleanMobile = mobileNumber == null ? "" : mobileNumber.trim();
        if (!cleanMobile.matches("\\d{10}")) {
            throw new BadRequestException("Enter a valid 10-digit mobile number.");
        }
        User user = userRepository.findByMobileNumber(cleanMobile)
                .orElseThrow(() -> new BadRequestException("No account registered with this mobile number."));
        return buildAuthResponse(user);
    }

    private AuthResponse buildAuthResponse(User user) {
        String token = jwtUtil.generateToken(user.getId(), user.getRole().name(), user.getFullName());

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
                            "ACTIVE"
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
                            farmer.getVerificationStatus()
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
                            "ACTIVE"
                    )
            );
        }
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
