package com.agribazaar.voice;

import com.agribazaar.analytics.MarketPrice;
import com.agribazaar.analytics.MarketPriceRepository;
import com.agribazaar.common.ApiResponse;
import com.agribazaar.config.AuthenticatedUser;
import com.agribazaar.crop.CropListing;
import com.agribazaar.crop.CropListingRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Supports the rule-based frontend Voice Assistant with live price lookups
 * and optional text-only command audit logging (never stores raw audio).
 */
@RestController
@RequestMapping("/api/voice")
public class VoiceController {

    private final CropListingRepository listingRepository;
    private final MarketPriceRepository marketPriceRepository;
    private final VoiceCommandLogRepository logRepository;

    public VoiceController(
            CropListingRepository listingRepository,
            MarketPriceRepository marketPriceRepository,
            VoiceCommandLogRepository logRepository
    ) {
        this.listingRepository = listingRepository;
        this.marketPriceRepository = marketPriceRepository;
        this.logRepository = logRepository;
    }

    @GetMapping("/price-lookup")
    public ResponseEntity<ApiResponse<Map<String, Object>>> lookupPrice(@RequestParam String crop) {
        if (crop == null || crop.isBlank()) {
            return ResponseEntity.badRequest().body(ApiResponse.fail("Crop query must not be empty."));
        }
        String query = crop.trim().toLowerCase();

        List<CropListing> matchingListings = listingRepository.findByStatusOrderByCreatedAtDesc("AVAILABLE")
                .stream()
                .filter(c -> c.getCropName().toLowerCase().contains(query))
                .toList();

        List<MarketPrice> refPrices = marketPriceRepository
                .findByCropNameContainingIgnoreCaseOrderByPriceDateAsc(crop.trim());

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("cropQuery", crop);

        if (!matchingListings.isEmpty()) {
            BigDecimal sum = matchingListings.stream()
                    .map(CropListing::getPricePerUnit)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal avg = sum.divide(BigDecimal.valueOf(matchingListings.size()), 2, RoundingMode.HALF_UP);
            result.put("farmerListingsCount", matchingListings.size());
            result.put("farmerAveragePrice", avg);
            result.put("farmerUnit", matchingListings.get(0).getUnit());
        } else {
            result.put("farmerListingsCount", 0);
        }

        if (!refPrices.isEmpty()) {
            MarketPrice latest = refPrices.get(refPrices.size() - 1);
            result.put("referenceMandiPrice", latest.getAvgPrice());
            result.put("referenceMandiUnit", latest.getUnit());
            result.put("referenceMarket", latest.getMarketName() + ", " + latest.getState());
            result.put("isDemoData", latest.isDemoData());
        }

        return ResponseEntity.ok(ApiResponse.ok(result));
    }

    public static class VoiceLogRequest {
        @NotBlank
        private String transcriptText;
        @NotBlank
        private String matchedIntent;
        private boolean executed = true;
        private String languageCode = "en-IN";

        public String getTranscriptText() { return transcriptText; }
        public void setTranscriptText(String transcriptText) { this.transcriptText = transcriptText; }
        public String getMatchedIntent() { return matchedIntent; }
        public void setMatchedIntent(String matchedIntent) { this.matchedIntent = matchedIntent; }
        public boolean isExecuted() { return executed; }
        public void setExecuted(boolean executed) { this.executed = executed; }
        public String getLanguageCode() { return languageCode; }
        public void setLanguageCode(String languageCode) { this.languageCode = languageCode; }
    }

    @PostMapping("/log")
    public ResponseEntity<ApiResponse<Void>> logVoiceCommand(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody VoiceLogRequest req
    ) {
        VoiceCommandLog log = new VoiceCommandLog();
        log.setUserId(user != null ? user.userId() : null);
        log.setUserRole(user != null ? user.role() : "GUEST");
        log.setTranscriptText(req.getTranscriptText());
        log.setMatchedIntent(req.getMatchedIntent());
        log.setExecuted(req.isExecuted());
        log.setLanguageCode(req.getLanguageCode() != null ? req.getLanguageCode() : "en-IN");
        logRepository.save(log);
        return ResponseEntity.ok(ApiResponse.ok("Logged", null));
    }
}
