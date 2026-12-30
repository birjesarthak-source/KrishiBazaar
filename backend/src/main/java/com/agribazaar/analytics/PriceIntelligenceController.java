package com.agribazaar.analytics;

import com.agribazaar.common.ApiResponse;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

/**
 * Public read endpoints for unified government retail + AGMARKNET mandi price intelligence.
 * Follows existing ApiResponse<T> convention.
 */
@RestController
@RequestMapping("/api/prices")
public class PriceIntelligenceController {

    private final RetailPriceRecordRepository retailRepository;
    private final AnalyticsService analyticsService;
    private final UnifiedPricingService unifiedPricingService;

    public PriceIntelligenceController(
            RetailPriceRecordRepository retailRepository,
            AnalyticsService analyticsService,
            UnifiedPricingService unifiedPricingService
    ) {
        this.retailRepository = retailRepository;
        this.analyticsService = analyticsService;
        this.unifiedPricingService = unifiedPricingService;
    }

    @GetMapping("/retail")
    public ResponseEntity<ApiResponse<List<RetailPriceRecord>>> getRetailPrices(
            @RequestParam(required = false) String commodity,
            @RequestParam(required = false) String state
    ) {
        List<RetailPriceRecord> records;
        if (commodity != null && !commodity.isBlank()) {
            records = retailRepository.findByCommodityIgnoreCaseOrderByReportDateDesc(commodity.trim());
        } else if (state != null && !state.isBlank()) {
            records = retailRepository.findByStateIgnoreCaseOrderByReportDateDesc(state.trim());
        } else {
            records = retailRepository.findAllByOrderByReportDateDesc();
        }
        return ResponseEntity.ok(ApiResponse.ok(records));
    }

    @GetMapping("/mandi")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getMandiPrices(
            @RequestParam(required = false) String district
    ) {
        return ResponseEntity.ok(ApiResponse.ok(analyticsService.getMarketPrices(district)));
    }

    @GetMapping("/compare")
    public ResponseEntity<ApiResponse<List<Map<String, Object>>>> comparePrices(
            @RequestParam(required = false) String district
    ) {
        return ResponseEntity.ok(ApiResponse.ok(unifiedPricingService.compareAll(district)));
    }

    @GetMapping("/farmer-recommendation")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getFarmerRecommendation(
            @RequestParam String commodity,
            @RequestParam(required = false, defaultValue = "Karnataka") String state,
            @RequestParam(required = false) String district,
            @RequestParam BigDecimal mandiPerKg,
            @RequestParam(required = false) BigDecimal proposedPricePerKg
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                unifiedPricingService.buildFarmerRecommendation(commodity, state, district, mandiPerKg, proposedPricePerKg)
        ));
    }

    @GetMapping("/history")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getHistory(
            @RequestParam(required = false) String crop,
            @RequestParam(required = false) String district
    ) {
        return ResponseEntity.ok(ApiResponse.ok(analyticsService.getPriceTrends(crop, district)));
    }

    @GetMapping("/analytics")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getAnalytics(
            @RequestParam(required = false) String district
    ) {
        return ResponseEntity.ok(ApiResponse.ok(analyticsService.getInsightsOverview(district)));
    }

    @GetMapping("/sync-status")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getSyncStatus() {
        return ResponseEntity.ok(ApiResponse.ok(unifiedPricingService.getSyncStatusSummary()));
    }
}
