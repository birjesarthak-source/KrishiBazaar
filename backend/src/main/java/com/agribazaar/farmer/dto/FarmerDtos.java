package com.agribazaar.farmer.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/** DTOs for Farmer profile, dashboard metrics, document uploads, and crop CRUD. */
public class FarmerDtos {

    public record DocumentDto(
            Long id,
            String documentType,
            String documentNumberMasked,
            String fileName,
            String verificationStatus,
            boolean formatCheckPassed,
            boolean detailsMatched,
            String checkSummary,
            Instant uploadedAt
    ) {}

    public record FarmerProfileResponse(
            Long id,
            Long userId,
            String fullName,
            String mobileNumber,
            String email,
            String state,
            String district,
            String village,
            String farmAddress,
            Double latitude,
            Double longitude,
            boolean showExactLocation,
            String profilePhotoUrl,
            String verificationStatus,
            String verificationNotes,
            List<DocumentDto> documents
    ) {}

    public static class UpdateFarmerProfileRequest {
        @NotBlank
        private String fullName;
        @NotBlank
        private String state;
        @NotBlank
        private String district;
        @NotBlank
        private String village;
        @NotBlank
        private String farmAddress;
        private Double latitude;
        private Double longitude;
        private Boolean showExactLocation;

        public String getFullName() { return fullName; }
        public void setFullName(String fullName) { this.fullName = fullName; }
        public String getState() { return state; }
        public void setState(String state) { this.state = state; }
        public String getDistrict() { return district; }
        public void setDistrict(String district) { this.district = district; }
        public String getVillage() { return village; }
        public void setVillage(String village) { this.village = village; }
        public String getFarmAddress() { return farmAddress; }
        public void setFarmAddress(String farmAddress) { this.farmAddress = farmAddress; }
        public Double getLatitude() { return latitude; }
        public void setLatitude(Double latitude) { this.latitude = latitude; }
        public Double getLongitude() { return longitude; }
        public void setLongitude(Double longitude) { this.longitude = longitude; }
        public Boolean getShowExactLocation() { return showExactLocation; }
        public void setShowExactLocation(Boolean showExactLocation) { this.showExactLocation = showExactLocation; }
    }

    public static class CropListingRequest {
        @NotBlank(message = "Crop name is required")
        private String cropName;
        @NotBlank(message = "Category is required")
        private String categoryName;
        private String variety;
        @NotNull(message = "Quantity is required")
        @DecimalMin(value = "0.0", message = "Quantity cannot be negative")
        private BigDecimal quantityAvailable;
        @NotBlank
        private String unit = "kg";
        @NotNull(message = "Price per unit is required")
        @DecimalMin(value = "0.1", message = "Price must be greater than zero")
        private BigDecimal pricePerUnit;
        @NotNull(message = "Harvest date is required")
        private LocalDate harvestDate;
        private LocalDate expectedAvailabilityDate;
        private String cultivationType = "CONVENTIONAL";
        @Size(max = 180, message = "Description cannot exceed 180 characters")
        private String description;
        @NotBlank(message = "Pickup address is required")
        private String pickupAddress;
        @NotBlank(message = "Mobile number is required")
        @Pattern(regexp = "^[6-9]\\d{9}$", message = "Mobile number must be a valid 10-digit Indian number")
        private String contactPhone;
        private Double latitude;
        private Double longitude;
        private String status = "AVAILABLE";
        private List<String> imageUrls;
        private String videoUrl;

        public String getCropName() { return cropName; }
        public void setCropName(String cropName) { this.cropName = cropName; }
        public String getCategoryName() { return categoryName; }
        public void setCategoryName(String categoryName) { this.categoryName = categoryName; }
        public String getVariety() { return variety; }
        public void setVariety(String variety) { this.variety = variety; }
        public BigDecimal getQuantityAvailable() { return quantityAvailable; }
        public void setQuantityAvailable(BigDecimal quantityAvailable) { this.quantityAvailable = quantityAvailable; }
        public String getUnit() { return unit; }
        public void setUnit(String unit) { this.unit = unit; }
        public BigDecimal getPricePerUnit() { return pricePerUnit; }
        public void setPricePerUnit(BigDecimal pricePerUnit) { this.pricePerUnit = pricePerUnit; }
        public LocalDate getHarvestDate() { return harvestDate; }
        public void setHarvestDate(LocalDate harvestDate) { this.harvestDate = harvestDate; }
        public LocalDate getExpectedAvailabilityDate() { return expectedAvailabilityDate; }
        public void setExpectedAvailabilityDate(LocalDate expectedAvailabilityDate) { this.expectedAvailabilityDate = expectedAvailabilityDate; }
        public String getCultivationType() { return cultivationType; }
        public void setCultivationType(String cultivationType) { this.cultivationType = cultivationType; }
        public String getDescription() { return description; }
        public void setDescription(String description) { this.description = description; }
        public String getPickupAddress() { return pickupAddress; }
        public void setPickupAddress(String pickupAddress) { this.pickupAddress = pickupAddress; }
        public String getContactPhone() { return contactPhone; }
        public void setContactPhone(String contactPhone) { this.contactPhone = contactPhone; }
        public Double getLatitude() { return latitude; }
        public void setLatitude(Double latitude) { this.latitude = latitude; }
        public Double getLongitude() { return longitude; }
        public void setLongitude(Double longitude) { this.longitude = longitude; }
        public String getStatus() { return status; }
        public void setStatus(String status) { this.status = status; }
        public List<String> getImageUrls() { return imageUrls; }
        public void setImageUrls(List<String> imageUrls) { this.imageUrls = imageUrls; }
        public String getVideoUrl() { return videoUrl; }
        public void setVideoUrl(String videoUrl) { this.videoUrl = videoUrl; }
    }

    public record CropQuantityStat(String cropName, BigDecimal quantity, String status) {}

    public record FarmerDashboardResponse(
            long totalListings,
            long availableCrops,
            long soldCrops,
            long pendingEnquiries,
            long pendingOrders,
            BigDecimal totalQuantityListed,
            String verificationStatus,
            List<CropQuantityStat> cropBreakdown
    ) {}
}
