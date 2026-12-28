package com.agribazaar.crop.dto;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/** DTOs for public marketplace crop listings and search responses. */
public class CropDtos {

    public record MediaDto(
            Long id,
            String mediaType,
            String mediaUrl,
            boolean primary
    ) {}

    public record CropResponse(
            Long id,
            Long farmerId,
            String farmerName,
            String farmerState,
            String farmerDistrict,
            String farmerVillage,
            String farmerVerificationStatus,
            String categoryName,
            String cropName,
            String variety,
            BigDecimal quantityAvailable,
            String unit,
            BigDecimal pricePerUnit,
            LocalDate harvestDate,
            LocalDate expectedAvailabilityDate,
            String cultivationType,
            String description,
            String pickupLocationDisplay,
            String contactPhone,
            Double latitude,
            Double longitude,
            boolean exactLocationShared,
            Double distanceKm,
            String status,
            String qualityGrade,
            String packagingType,
            BigDecimal minOrderQty,
            Integer shelfLifeDays,
            BigDecimal moisturePercent,
            boolean demoListing,
            List<MediaDto> media,
            Instant createdAt
    ) {}

    public record CategoryDto(
            Long id,
            String name,
            String description
    ) {}
}
