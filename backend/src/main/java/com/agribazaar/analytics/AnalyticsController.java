package com.agribazaar.analytics;

import com.agribazaar.common.ApiResponse;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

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

    public AnalyticsController(
            AnalyticsService analyticsService,
            DataGovMandiService dataGovMandiService,
            WeatherAdvisoryService weatherAdvisoryService
    ) {
        this.analyticsService = analyticsService;
        this.dataGovMandiService = dataGovMandiService;
        this.weatherAdvisoryService = weatherAdvisoryService;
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
    public ResponseEntity<ApiResponse<Map<String, Object>>> getPrices(
            @RequestParam(required = false) String district) {
        return ResponseEntity.ok(ApiResponse.ok(analyticsService.getMarketPrices(district)));
    }

    @GetMapping("/trends")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getTrends(
            @RequestParam(required = false) String crop,
            @RequestParam(required = false) String district,
            @RequestParam(required = false, defaultValue = "30") int days) {
        return ResponseEntity.ok(ApiResponse.ok(analyticsService.getPriceTrends(crop, district, days)));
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
}
