package com.agribazaar.analytics;

import com.agribazaar.common.ApiResponse;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.List;

/**
 * REST controller for Karnataka-focused Crop Supply, Demand, Market Prices,
 * Open-Meteo Weather Advisory, Multi-Source Insights, Live AGMARKNET Sync,
 * Trends, and Indicative 31-District Crop Recommendations.
 */
@RestController
@RequestMapping("/api/analytics")
public class AnalyticsController {

    private final AnalyticsService analyticsService;
    private final DataGovMandiService dataGovMandiService;
    private final WeatherAdvisoryService weatherAdvisoryService;
    private final MarketPriceIntelligenceService marketPriceIntelligenceService;

    public AnalyticsController(
            AnalyticsService analyticsService,
            DataGovMandiService dataGovMandiService,
            WeatherAdvisoryService weatherAdvisoryService,
            MarketPriceIntelligenceService marketPriceIntelligenceService
    ) {
        this.analyticsService = analyticsService;
        this.dataGovMandiService = dataGovMandiService;
        this.weatherAdvisoryService = weatherAdvisoryService;
        this.marketPriceIntelligenceService = marketPriceIntelligenceService;
    }

    @GetMapping("/supply")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getSupply() {
        return ResponseEntity.ok(ApiResponse.ok(analyticsService.getSupplyAnalytics()));
    }

    @GetMapping("/demand")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getDemand() {
        return ResponseEntity.ok(ApiResponse.ok(analyticsService.getDemandAnalytics()));
    }

    @GetMapping("/prices")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getPrices() {
        return ResponseEntity.ok(ApiResponse.ok(analyticsService.getMarketPrices()));
    }

    @GetMapping("/trends")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getTrends(
            @RequestParam(required = false) String crop) {
        return ResponseEntity.ok(ApiResponse.ok(analyticsService.getPriceTrends(crop)));
    }

    @GetMapping("/recommendations")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getRecommendations(
            @RequestParam(required = false) String state,
            @RequestParam(required = false) String season,
            @RequestParam(required = false) String district) {
        return ResponseEntity.ok(ApiResponse.ok(analyticsService.getCropRecommendations(state, season, district)));
    }

    @GetMapping("/weather")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getWeather(
            @RequestParam(required = false) String district) {
        return ResponseEntity.ok(ApiResponse.ok(weatherAdvisoryService.getAgroWeather("Karnataka", district)));
    }

    @GetMapping("/insights")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getInsights(
            @RequestParam(required = false) String district) {
        return ResponseEntity.ok(ApiResponse.ok(analyticsService.getInsightsOverview(district)));
    }

    @GetMapping("/mandi-status")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getMandiStatus() {
        return ResponseEntity.ok(ApiResponse.ok(dataGovMandiService.getStatus()));
    }

    public static class SyncMandiRequest {
        private String commodity;
        private String state;

        public String getCommodity() {
            return commodity;
        }

        public void setCommodity(String commodity) {
            this.commodity = commodity;
        }

        public String getState() {
            return state;
        }

        public void setState(String state) {
            this.state = state;
        }
    }

    @PostMapping("/sync-mandi")
    public ResponseEntity<ApiResponse<Map<String, Object>>> syncMandi(
            @RequestBody(required = false) SyncMandiRequest req) {
        String commodity = req != null ? req.getCommodity() : null;
        String state = req != null ? req.getState() : null;
        var res = dataGovMandiService.syncLiveMandiPrices(commodity, state);
        return ResponseEntity.ok(ApiResponse.ok((String) res.get("message"), res));
    }

    @PostMapping("/sync-core")
    public ResponseEntity<ApiResponse<Map<String, Object>>> syncCore(
            @RequestBody(required = false) SyncMandiRequest req) {
        String state = req != null ? req.getState() : null;
        var res = dataGovMandiService.syncCoreCommodities(state);
        return ResponseEntity.ok(ApiResponse.ok((String) res.get("message"), res));
    }

    @GetMapping("/market/prices")
    public ResponseEntity<ApiResponse<Map<String, Object>>> marketPrices(
            @RequestParam(required = false) String commodity,
            @RequestParam(required = false) String state,
            @RequestParam(required = false) String market) {
        Map<String, Object> result = new java.util.LinkedHashMap<>();
        result.put("estimates", marketPriceIntelligenceService.getEstimates(commodity, state, market));
        result.put("sources", marketPriceIntelligenceService.getSources());
        result.put("disclaimer", "Reported observations and calculated representative prices are labelled separately.");
        return ResponseEntity.ok(ApiResponse.ok(result));
    }

    @GetMapping("/market/prices/compare")
    public ResponseEntity<ApiResponse<Map<String, Object>>> comparePrices(
            @RequestParam(required = false) String commodity,
            @RequestParam(required = false) String state) {
        return ResponseEntity.ok(ApiResponse.ok(marketPriceIntelligenceService.compare(commodity, state)));
    }

    @GetMapping("/market/prices/estimates")
    public ResponseEntity<ApiResponse<java.util.List<Map<String, Object>>>> estimates(
            @RequestParam(required = false) String commodity,
            @RequestParam(required = false) String state,
            @RequestParam(required = false) String market) {
        return ResponseEntity.ok(ApiResponse.ok(marketPriceIntelligenceService.getEstimates(commodity, state, market)));
    }

    @GetMapping("/market/prices/history")
    public ResponseEntity<ApiResponse<java.util.List<Map<String, Object>>>> history(
            @RequestParam String commodity,
            @RequestParam(required = false) String market) {
        return ResponseEntity.ok(ApiResponse.ok(marketPriceIntelligenceService.getHistory(commodity, market)));
    }

    @GetMapping("/market/prices/sources")
    public ResponseEntity<ApiResponse<java.util.List<Map<String, Object>>>> sources() {
        return ResponseEntity.ok(ApiResponse.ok(marketPriceIntelligenceService.getSources()));
    }

    @GetMapping("/market/prices/predictions")
    public ResponseEntity<ApiResponse<Map<String, Object>>> predictions(
            @RequestParam String commodity,
            @RequestParam(required = false) String market,
            @RequestParam(defaultValue = "7") int horizonDays) {
        if (horizonDays != 7 && horizonDays != 30) {
            throw new IllegalArgumentException("horizonDays must be 7 or 30");
        }
        return ResponseEntity.ok(ApiResponse.ok(marketPriceIntelligenceService.getPrediction(commodity, market, horizonDays)));
    }

    @PostMapping("/market/prices/sync")
    public ResponseEntity<ApiResponse<Map<String, Object>>> syncMarketPrices(
            @RequestBody(required = false) SyncMandiRequest req) {
        String commodity = req != null ? req.getCommodity() : null;
        String state = req != null ? req.getState() : null;
        List<Map<String, Object>> providerResults = marketPriceIntelligenceService.syncAllProviders(commodity, state);
        Map<String, Object> sync = new java.util.LinkedHashMap<>();
        sync.put("providerResults", providerResults);
        sync.put("message", "Provider sync completed. Check providerResults for individual source status.");
        Map<String, Object> agmarknet = providerResults.stream()
                .filter(r -> "AGMARKNET".equals(r.get("source")))
                .findFirst().orElse(Map.of());
        sync.put("agmarknet", agmarknet);
        if (Boolean.TRUE.equals(agmarknet.get("success"))) {
            marketPriceIntelligenceService.markAgmarknetSync();
        }
        int estimates = marketPriceIntelligenceService.persistEstimates(commodity, state);
        sync.put("estimatesPersisted", estimates);
        sync.put("providerStatus", marketPriceIntelligenceService.getSources());
        return ResponseEntity.ok(ApiResponse.ok((String) sync.get("message"), sync));
    }
}
