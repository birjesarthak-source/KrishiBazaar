package com.agribazaar.crop;

import com.agribazaar.analytics.CropDemand;
import com.agribazaar.analytics.CropDemandRepository;
import com.agribazaar.common.ResourceNotFoundException;
import com.agribazaar.crop.dto.CropDtos;
import com.agribazaar.farmer.Farmer;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;

/**
 * Marketplace service providing public crop discovery, multi-criteria filtering,
 * Haversine distance calculation, and farmer location privacy enforcement.
 */
@Service
public class CropService {

    private final CropListingRepository listingRepository;
    private final CropCategoryRepository categoryRepository;
    private final CropDemandRepository demandRepository;

    public CropService(
            CropListingRepository listingRepository,
            CropCategoryRepository categoryRepository,
            CropDemandRepository demandRepository
    ) {
        this.listingRepository = listingRepository;
        this.categoryRepository = categoryRepository;
        this.demandRepository = demandRepository;
    }

    public List<CropDtos.CategoryDto> getAllCategories() {
        return categoryRepository.findAll().stream()
                .map(c -> new CropDtos.CategoryDto(c.getId(), c.getName(), c.getDescription()))
                .toList();
    }

    public List<CropDtos.CropResponse> getAvailableCrops() {
        return listingRepository.findByStatusOrderByCreatedAtDesc("AVAILABLE")
                .stream()
                .map(c -> toResponse(c, null, null))
                .toList();
    }

    public CropDtos.CropResponse getCropById(Long id) {
        CropListing listing = listingRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Crop listing not found."));
        return toResponse(listing, null, null);
    }

    public List<CropDtos.CropResponse> searchCrops(
            String query,
            String category,
            String state,
            String district,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            BigDecimal minQuantity,
            String cultivationType,
            Double userLat,
            Double userLng,
            Double maxDistanceKm,
            String sortBy
    ) {
        if (query != null && query.trim().length() >= 3) {
            recordSearchSignal(query.trim(), state);
        }

        String q = query == null ? "" : query.trim().toLowerCase();

        List<CropDtos.CropResponse> filtered = listingRepository.findByStatusOrderByCreatedAtDesc("AVAILABLE")
                .stream()
                .filter(c -> q.isEmpty()
                        || c.getCropName().toLowerCase().contains(q)
                        || (c.getVariety() != null && c.getVariety().toLowerCase().contains(q))
                        || (c.getDescription() != null && c.getDescription().toLowerCase().contains(q))
                        || c.getFarmer().getDistrict().toLowerCase().contains(q)
                        || c.getFarmer().getState().toLowerCase().contains(q))
                .filter(c -> category == null || category.isBlank() || category.equalsIgnoreCase("All")
                        || c.getCategory().getName().equalsIgnoreCase(category.trim()))
                .filter(c -> state == null || state.isBlank()
                        || c.getFarmer().getState().equalsIgnoreCase(state.trim()))
                .filter(c -> district == null || district.isBlank()
                        || c.getFarmer().getDistrict().equalsIgnoreCase(district.trim()))
                .filter(c -> minPrice == null || c.getPricePerUnit().compareTo(minPrice) >= 0)
                .filter(c -> maxPrice == null || c.getPricePerUnit().compareTo(maxPrice) <= 0)
                .filter(c -> minQuantity == null || c.getQuantityAvailable().compareTo(minQuantity) >= 0)
                .filter(c -> cultivationType == null || cultivationType.isBlank()
                        || c.getCultivationType().equalsIgnoreCase(cultivationType.trim()))
                .map(c -> toResponse(c, userLat, userLng))
                .filter(dto -> maxDistanceKm == null || (dto.distanceKm() != null && dto.distanceKm() <= maxDistanceKm))
                .toList();

        if ("price_asc".equalsIgnoreCase(sortBy)) {
            return filtered.stream().sorted(Comparator.comparing(CropDtos.CropResponse::pricePerUnit)).toList();
        }
        if ("price_desc".equalsIgnoreCase(sortBy)) {
            return filtered.stream().sorted(Comparator.comparing(CropDtos.CropResponse::pricePerUnit).reversed()).toList();
        }
        if ("distance".equalsIgnoreCase(sortBy)) {
            return filtered.stream()
                    .sorted(Comparator.comparing(CropDtos.CropResponse::distanceKm, Comparator.nullsLast(Comparator.naturalOrder())))
                    .toList();
        }
        return filtered;
    }

    public List<CropDtos.CropResponse> getNearbyCrops(Double lat, Double lng, Double radiusKm) {
        double maxDist = radiusKm != null ? radiusKm : 150.0;
        return searchCrops(null, null, null, null, null, null, null, null, lat, lng, maxDist, "distance");
    }

    private void recordSearchSignal(String term, String state) {
        try {
            String targetState = (state != null && !state.isBlank()) ? state.trim() : "All India";
            String normalizedCrop = Character.toUpperCase(term.charAt(0)) + term.substring(1).toLowerCase();
            CropDemand demand = demandRepository
                    .findFirstByCropNameIgnoreCaseAndStateIgnoreCase(normalizedCrop, targetState)
                    .orElseGet(() -> {
                        CropDemand d = new CropDemand();
                        d.setCropName(normalizedCrop);
                        d.setState(targetState);
                        d.setPeriodLabel("Current Cycle");
                        d.setEstimatedBaseline(false);
                        return d;
                    });
            demand.setSearchCount(demand.getSearchCount() + 1);
            demandRepository.save(demand);
        } catch (Exception ignored) {
            // Analytics signal recording must never block marketplace search
        }
    }

    public CropDtos.CropResponse toResponse(CropListing c, Double userLat, Double userLng) {
        Farmer farmer = c.getFarmer();
        boolean shareExact = farmer.isShowExactLocation();

        Double rawLat = c.getLatitude() != null ? c.getLatitude() : farmer.getLatitude();
        Double rawLng = c.getLongitude() != null ? c.getLongitude() : farmer.getLongitude();

        Double distanceKm = null;
        if (userLat != null && userLng != null && rawLat != null && rawLng != null) {
            distanceKm = Math.round(haversineKm(userLat, userLng, rawLat, rawLng) * 10.0) / 10.0;
        }

        // Respect farmer's privacy consent: approximate coordinates if exact location is hidden
        Double displayLat = rawLat;
        Double displayLng = rawLng;
        if (!shareExact && rawLat != null && rawLng != null) {
            displayLat = Math.round(rawLat * 50.0) / 50.0;
            displayLng = Math.round(rawLng * 50.0) / 50.0;
        }

        String pickupDisplay = shareExact
                ? c.getPickupAddress()
                : farmer.getVillage() + ", " + farmer.getDistrict() + ", " + farmer.getState() + " (Contact farmer for exact gate)";

        List<CropDtos.MediaDto> mediaList = c.getMedia().stream()
                .map(m -> new CropDtos.MediaDto(m.getId(), m.getMediaType(), m.getMediaUrl(), m.isPrimary()))
                .toList();

        return new CropDtos.CropResponse(
                c.getId(),
                farmer.getId(),
                farmer.getUser().getFullName(),
                farmer.getState(),
                farmer.getDistrict(),
                farmer.getVillage(),
                farmer.getVerificationStatus(),
                c.getCategory().getName(),
                c.getCropName(),
                c.getVariety(),
                c.getQuantityAvailable(),
                c.getUnit(),
                c.getPricePerUnit(),
                c.getHarvestDate(),
                c.getExpectedAvailabilityDate(),
                c.getCultivationType(),
                c.getDescription(),
                pickupDisplay,
                c.getContactPhone(),
                displayLat,
                displayLng,
                shareExact,
                distanceKm,
                c.getStatus(),
                c.getQualityGrade() != null ? c.getQualityGrade() : "Grade A",
                c.getPackagingType() != null ? c.getPackagingType() : "Crate",
                c.getMinOrderQty() != null ? c.getMinOrderQty() : BigDecimal.ONE,
                c.getShelfLifeDays(),
                c.getMoisturePercent(),
                c.isDemoListing(),
                mediaList,
                c.getCreatedAt()
        );
    }

    private double haversineKm(double lat1, double lon1, double lat2, double lon2) {
        final double R = 6371.0;
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }
}
