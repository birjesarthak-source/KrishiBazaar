package com.agribazaar.farmer;

import com.agribazaar.analytics.AnalyticsService;
import com.agribazaar.common.*;
import com.agribazaar.crop.*;
import com.agribazaar.crop.dto.CropDtos;
import com.agribazaar.farmer.dto.FarmerDtos;
import com.agribazaar.order.Order;
import com.agribazaar.order.EnquiryRepository;
import com.agribazaar.order.OrderRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

/** Business logic for Farmer profile, document checks, dashboard stats, and crop CRUD. */
@Service
public class FarmerService {

    private final FarmerRepository farmerRepository;
    private final FarmerDocumentRepository documentRepository;
    private final CropListingRepository listingRepository;
    private final CropCategoryRepository categoryRepository;
    private final CropService cropService;
    private final EnquiryRepository enquiryRepository;
    private final OrderRepository orderRepository;
    private final FileStorageService fileStorageService;
    private final DocumentValidationService documentValidationService;
    private final AnalyticsService analyticsService;

    public FarmerService(
            FarmerRepository farmerRepository,
            FarmerDocumentRepository documentRepository,
            CropListingRepository listingRepository,
            CropCategoryRepository categoryRepository,
            CropService cropService,
            EnquiryRepository enquiryRepository,
            OrderRepository orderRepository,
            FileStorageService fileStorageService,
            DocumentValidationService documentValidationService,
            AnalyticsService analyticsService
    ) {
        this.farmerRepository = farmerRepository;
        this.documentRepository = documentRepository;
        this.listingRepository = listingRepository;
        this.categoryRepository = categoryRepository;
        this.cropService = cropService;
        this.enquiryRepository = enquiryRepository;
        this.orderRepository = orderRepository;
        this.fileStorageService = fileStorageService;
        this.documentValidationService = documentValidationService;
        this.analyticsService = analyticsService;
    }

    public Farmer requireFarmerByUserId(Long userId) {
        return farmerRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Farmer profile not found."));
    }

    /**
     * Strict backend enforcement: farmers CANNOT create or publish crop listings
     * until their RTC document has been verified and approved by an Admin.
     */
    private void assertFarmerRtcVerified(Farmer farmer) {
        String status = farmer.getVerificationStatus() == null
                ? "NOT_SUBMITTED"
                : farmer.getVerificationStatus().trim().toUpperCase();
        if (!"VERIFIED".equals(status)) {
            String msg = switch (status) {
                case "PENDING", "UNDER_REVIEW", "CHECKS_PASSED_PENDING_REVIEW", "PENDING_VERIFICATION" ->
                        "Your RTC is awaiting admin verification. Selling is locked until approved.";
                case "REJECTED" ->
                        "Your RTC was rejected. Please re-upload a corrected RTC document to unlock crop selling.";
                default ->
                        "Upload your RTC document to unlock crop selling.";
            };
            throw new UnauthorizedActionException(msg);
        }
    }

    public FarmerDtos.FarmerProfileResponse getProfile(Long userId) {
        Farmer farmer = requireFarmerByUserId(userId);
        List<FarmerDtos.DocumentDto> docs = documentRepository.findByFarmerIdOrderByUploadedAtDesc(farmer.getId())
                .stream()
                .map(d -> new FarmerDtos.DocumentDto(
                        d.getId(),
                        d.getDocumentType(),
                        d.getDocumentNumberMasked(),
                        d.getFileName(),
                        d.getVerificationStatus(),
                        d.isFormatCheckPassed(),
                        d.isDetailsMatched(),
                        d.getCheckSummary(),
                        d.getUploadedAt()
                ))
                .toList();

        return new FarmerDtos.FarmerProfileResponse(
                farmer.getId(),
                farmer.getUser().getId(),
                farmer.getUser().getFullName(),
                farmer.getUser().getMobileNumber(),
                farmer.getUser().getEmail(),
                farmer.getState(),
                farmer.getDistrict(),
                farmer.getVillage(),
                farmer.getFarmAddress(),
                farmer.getLatitude(),
                farmer.getLongitude(),
                farmer.isShowExactLocation(),
                farmer.getProfilePhotoUrl(),
                farmer.getVerificationStatus(),
                farmer.getVerificationNotes(),
                docs
        );
    }

    @Transactional
    public FarmerDtos.FarmerProfileResponse updateProfile(Long userId, FarmerDtos.UpdateFarmerProfileRequest req) {
        Farmer farmer = requireFarmerByUserId(userId);
        farmer.getUser().setFullName(req.getFullName().trim());
        farmer.setState(req.getState().trim());
        farmer.setDistrict(req.getDistrict().trim());
        farmer.setVillage(req.getVillage().trim());
        farmer.setFarmAddress(req.getFarmAddress().trim());
        if (req.getLatitude() != null) farmer.setLatitude(req.getLatitude());
        if (req.getLongitude() != null) farmer.setLongitude(req.getLongitude());
        if (req.getShowExactLocation() != null) farmer.setShowExactLocation(req.getShowExactLocation());
        farmerRepository.save(farmer);
        return getProfile(userId);
    }

    @Transactional
    public FarmerDtos.DocumentDto uploadDocument(
            Long userId,
            String documentType,
            String documentNumber,
            MultipartFile file
    ) {
        Farmer farmer = requireFarmerByUserId(userId);
        var stored = fileStorageService.storeDocument(file);
        var validation = documentValidationService.validateSupportingDocument(
                documentType,
                documentNumber,
                farmer.getUser().getFullName(),
                farmer.getState(),
                stored.mimeType(),
                stored.sizeBytes()
        );

        FarmerDocument doc = new FarmerDocument();
        doc.setFarmer(farmer);
        doc.setDocumentType(documentType != null ? documentType.toUpperCase() : "FARMER_ID");
        doc.setDocumentNumberMasked(validation.maskedNumber());
        doc.setFileName(stored.originalName());
        doc.setFilePath(stored.publicUrl());
        doc.setFileSizeBytes(stored.sizeBytes());
        doc.setMimeType(stored.mimeType());
        doc.setFormatCheckPassed(validation.formatCheckPassed());
        doc.setDetailsMatched(validation.detailsMatched());
        doc.setVerificationStatus(validation.verificationStatus());
        doc.setCheckSummary(validation.summary());
        doc = documentRepository.save(doc);

        farmer.setVerificationStatus(validation.verificationStatus());
        farmer.setVerificationNotes(validation.summary());
        farmerRepository.save(farmer);

        return new FarmerDtos.DocumentDto(
                doc.getId(),
                doc.getDocumentType(),
                doc.getDocumentNumberMasked(),
                doc.getFileName(),
                doc.getVerificationStatus(),
                doc.isFormatCheckPassed(),
                doc.isDetailsMatched(),
                doc.getCheckSummary(),
                doc.getUploadedAt()
        );
    }

    public FarmerDtos.FarmerDashboardResponse getDashboard(Long userId) {
        Farmer farmer = requireFarmerByUserId(userId);
        List<CropListing> listings = listingRepository.findByFarmerIdOrderByCreatedAtDesc(farmer.getId());

        long available = listings.stream().filter(c -> "AVAILABLE".equalsIgnoreCase(c.getStatus())).count();
        long soldListings = listings.stream().filter(c -> "SOLD".equalsIgnoreCase(c.getStatus())).count();
        BigDecimal totalQty = listings.stream()
                .filter(c -> "AVAILABLE".equalsIgnoreCase(c.getStatus()))
                .map(CropListing::getQuantityAvailable)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        List<Order> farmerOrders = orderRepository.findByFarmerIdOrderByCreatedAtDesc(farmer.getId());
        long completedOrders = farmerOrders.stream()
                .filter(o -> "COMPLETED".equalsIgnoreCase(o.getStatus()))
                .count();
        long sold = Math.max(completedOrders, soldListings);
        long pendingEnquiries = enquiryRepository.countByFarmerIdAndStatus(farmer.getId(), "PENDING");
        long pendingOrders = farmerOrders.stream()
                .filter(o -> "PENDING".equalsIgnoreCase(o.getStatus()) || "READY_FOR_PICKUP".equalsIgnoreCase(o.getStatus()))
                .count();

        List<FarmerDtos.CropQuantityStat> breakdown = listings.stream()
                .filter(c -> "AVAILABLE".equalsIgnoreCase(c.getStatus())
                        && c.getQuantityAvailable() != null
                        && c.getQuantityAvailable().compareTo(BigDecimal.ZERO) > 0)
                .limit(8)
                .map(c -> new FarmerDtos.CropQuantityStat(c.getCropName(), c.getQuantityAvailable(), c.getStatus()))
                .toList();

        return new FarmerDtos.FarmerDashboardResponse(
                listings.size(),
                available,
                sold,
                pendingEnquiries,
                pendingOrders,
                totalQty,
                farmer.getVerificationStatus(),
                breakdown
        );
    }

    public List<CropDtos.CropResponse> getMyCrops(Long userId) {
        Farmer farmer = requireFarmerByUserId(userId);
        return listingRepository.findByFarmerIdOrderByCreatedAtDesc(farmer.getId())
                .stream()
                .map(c -> cropService.toResponse(c, null, null))
                .toList();
    }

    @Transactional
    public CropDtos.CropResponse createCrop(
            Long userId,
            FarmerDtos.CropListingRequest req,
            List<MultipartFile> images,
            MultipartFile video
    ) {
        Farmer farmer = requireFarmerByUserId(userId);
        assertFarmerRtcVerified(farmer);
        CropCategory category = resolveOrCreateCategory(req.getCategoryName());

        CropListing listing = new CropListing();
        listing.setFarmer(farmer);
        listing.setCategory(category);
        applyListingFields(listing, req, farmer);

        List<CropMedia> mediaList = new ArrayList<>();
        if (images != null) {
            boolean first = true;
            for (MultipartFile img : images) {
                if (img != null && !img.isEmpty()) {
                    var stored = fileStorageService.storeCropImage(img);
                    CropMedia m = new CropMedia();
                    m.setCropListing(listing);
                    m.setMediaType("IMAGE");
                    m.setMediaUrl(stored.publicUrl());
                    m.setPrimary(first);
                    mediaList.add(m);
                    first = false;
                }
            }
        }
        if (req.getImageUrls() != null) {
            boolean noPrimaryYet = mediaList.isEmpty();
            for (String url : req.getImageUrls()) {
                if (url != null && !url.isBlank()) {
                    CropMedia m = new CropMedia();
                    m.setCropListing(listing);
                    m.setMediaType("IMAGE");
                    m.setMediaUrl(url.trim());
                    m.setPrimary(noPrimaryYet);
                    mediaList.add(m);
                    noPrimaryYet = false;
                }
            }
        }
        if (video != null && !video.isEmpty()) {
            var storedVideo = fileStorageService.storeCropVideo(video);
            CropMedia vm = new CropMedia();
            vm.setCropListing(listing);
            vm.setMediaType("VIDEO");
            vm.setMediaUrl(storedVideo.publicUrl());
            vm.setPrimary(false);
            mediaList.add(vm);
        } else if (req.getVideoUrl() != null && !req.getVideoUrl().isBlank()) {
            CropMedia vm = new CropMedia();
            vm.setCropListing(listing);
            vm.setMediaType("VIDEO");
            vm.setMediaUrl(req.getVideoUrl().trim());
            vm.setPrimary(false);
            mediaList.add(vm);
        }

        if (mediaList.isEmpty()) {
            CropMedia fallback = new CropMedia();
            fallback.setCropListing(listing);
            fallback.setMediaType("IMAGE");
            fallback.setMediaUrl("https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=900&q=80");
            fallback.setPrimary(true);
            mediaList.add(fallback);
        }

        listing.setMedia(mediaList);
        listing = listingRepository.save(listing);
        return cropService.toResponse(listing, null, null);
    }

    @Transactional
    public CropDtos.CropResponse updateCrop(Long userId, Long cropId, FarmerDtos.CropListingRequest req) {
        Farmer farmer = requireFarmerByUserId(userId);
        CropListing listing = listingRepository.findById(cropId)
                .orElseThrow(() -> new ResourceNotFoundException("Crop listing not found."));
        if (!listing.getFarmer().getId().equals(farmer.getId())) {
            throw new UnauthorizedActionException("You can only modify your own crop listings.");
        }
        String requestedStatus = (req.getStatus() != null && !req.getStatus().isBlank())
                ? req.getStatus().trim().toUpperCase()
                : listing.getStatus();
        if ("AVAILABLE".equalsIgnoreCase(requestedStatus)) {
            assertFarmerRtcVerified(farmer);
        }

        listing.setCategory(resolveOrCreateCategory(req.getCategoryName()));
        applyListingFields(listing, req, farmer);

        if (req.getImageUrls() != null) {
            listing.getMedia().removeIf(m -> "IMAGE".equalsIgnoreCase(m.getMediaType()));
            boolean first = true;
            for (String url : req.getImageUrls()) {
                if (url != null && !url.isBlank()) {
                    CropMedia m = new CropMedia();
                    m.setCropListing(listing);
                    m.setMediaType("IMAGE");
                    m.setMediaUrl(url.trim());
                    m.setPrimary(first);
                    listing.getMedia().add(m);
                    first = false;
                }
            }
        }
        if (req.getVideoUrl() != null) {
            listing.getMedia().removeIf(m -> "VIDEO".equalsIgnoreCase(m.getMediaType()));
            if (!req.getVideoUrl().isBlank()) {
                CropMedia vm = new CropMedia();
                vm.setCropListing(listing);
                vm.setMediaType("VIDEO");
                vm.setMediaUrl(req.getVideoUrl().trim());
                vm.setPrimary(false);
                listing.getMedia().add(vm);
            }
        }

        listing = listingRepository.save(listing);
        return cropService.toResponse(listing, null, null);
    }

    @Transactional
    public CropDtos.CropResponse markCropSold(Long userId, Long cropId) {
        Farmer farmer = requireFarmerByUserId(userId);
        CropListing listing = listingRepository.findById(cropId)
                .orElseThrow(() -> new ResourceNotFoundException("Crop listing not found."));
        if (!listing.getFarmer().getId().equals(farmer.getId())) {
            throw new UnauthorizedActionException("You can only update your own crop listings.");
        }
        listing.setStatus("SOLD");
        listing.setQuantityAvailable(BigDecimal.ZERO);
        listing = listingRepository.save(listing);
        return cropService.toResponse(listing, null, null);
    }

    @Transactional
    public void deleteCrop(Long userId, Long cropId) {
        Farmer farmer = requireFarmerByUserId(userId);
        CropListing listing = listingRepository.findById(cropId)
                .orElseThrow(() -> new ResourceNotFoundException("Crop listing not found."));
        if (!listing.getFarmer().getId().equals(farmer.getId())) {
            throw new UnauthorizedActionException("You can only delete your own crop listings.");
        }
        listingRepository.delete(listing);
    }

    private CropCategory resolveOrCreateCategory(String categoryName) {
        String clean = categoryName.trim();
        return categoryRepository.findByNameIgnoreCase(clean)
                .orElseGet(() -> {
                    CropCategory c = new CropCategory();
                    c.setName(clean);
                    return categoryRepository.save(c);
                });
    }

    private void applyListingFields(CropListing listing, FarmerDtos.CropListingRequest req, Farmer farmer) {
        String cleanCropName = req.getCropName().trim();
        String unit = (req.getUnit() != null && !req.getUnit().isBlank()) ? req.getUnit().trim().toLowerCase() : "kg";

        listing.setCropName(cleanCropName);
        listing.setVariety((req.getVariety() != null && !req.getVariety().isBlank()) ? req.getVariety().trim() : null);
        listing.setQuantityAvailable(req.getQuantityAvailable());
        listing.setUnit(unit);
        listing.setPricePerUnit(req.getPricePerUnit());
        listing.setHarvestDate(req.getHarvestDate() != null ? req.getHarvestDate() : java.time.LocalDate.now());
        listing.setExpectedAvailabilityDate(req.getExpectedAvailabilityDate());
        listing.setCultivationType(
                (req.getCultivationType() != null && !req.getCultivationType().isBlank())
                        ? req.getCultivationType().trim().toUpperCase()
                        : "CONVENTIONAL"
        );
        String cleanDesc = req.getDescription() != null ? req.getDescription().trim() : "";
        if (cleanDesc.length() > 180) {
            throw new BadRequestException("Description cannot exceed 180 characters.");
        }
        listing.setDescription(cleanDesc);

        String cleanAddress = req.getPickupAddress() != null ? req.getPickupAddress().trim() : "";
        if (cleanAddress.isBlank()) {
            throw new BadRequestException("Pickup address is required.");
        }
        listing.setPickupAddress(cleanAddress);

        String cleanPhone = req.getContactPhone() != null ? req.getContactPhone().trim() : "";
        if (!cleanPhone.matches("^[6-9]\\d{9}$")) {
            throw new BadRequestException("Mobile number must be a valid 10-digit Indian number.");
        }
        listing.setContactPhone(cleanPhone);
        listing.setLatitude(req.getLatitude() != null ? req.getLatitude() : farmer.getLatitude());
        listing.setLongitude(req.getLongitude() != null ? req.getLongitude() : farmer.getLongitude());
        if (req.getStatus() != null && !req.getStatus().isBlank()) {
            listing.setStatus(req.getStatus().trim().toUpperCase());
        }
    }
}
