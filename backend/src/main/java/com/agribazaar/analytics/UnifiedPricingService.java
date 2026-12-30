package com.agribazaar.analytics;

import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.*;

/**
 * Unified pricing engine combining:
 * - Actual APMC mandi reference (IQR-trimmed median modal price / 100 -> ₹/kg)
 * - Actual government retail price (matching hierarchy: CENTRE -> DISTRICT -> STATE -> ALL_INDIA)
 * - Provisional estimated retail fallback (+35% veg, +32% fruit, +22% grains/pulses/oilseeds/spices)
 * - Advisory Farmer Sell Band & Sweet Spot (never forces a legal minimum, flags retail < mandi discrepancies)
 */
@Service
public class UnifiedPricingService {

    private final RetailPriceRecordRepository retailRepository;
    private final AnalyticsService analyticsService;
    private final PriceSyncLogRepository syncLogRepository;
    private final MarketPriceRepository marketPriceRepository;

    public UnifiedPricingService(
            RetailPriceRecordRepository retailRepository,
            AnalyticsService analyticsService,
            PriceSyncLogRepository syncLogRepository,
            MarketPriceRepository marketPriceRepository
    ) {
        this.retailRepository = retailRepository;
        this.analyticsService = analyticsService;
        this.syncLogRepository = syncLogRepository;
        this.marketPriceRepository = marketPriceRepository;
    }

    public Map<String, Object> resolveRetailBenchmark(String commodity, String state, String district, BigDecimal mandiPerKg) {
        List<RetailPriceRecord> all = retailRepository.findByCommodityIgnoreCaseOrderByReportDateDesc(commodity);

        Optional<RetailPriceRecord> match = Optional.empty();
        if (district != null && !district.isBlank()) {
            String d = district.trim().toLowerCase(Locale.ROOT);
            match = all.stream().filter(r -> r.getCentre() != null && r.getCentre().toLowerCase(Locale.ROOT).contains(d)).findFirst()
                    .or(() -> all.stream().filter(r -> r.getDistrict() != null && r.getDistrict().equalsIgnoreCase(district.trim())).findFirst());
        }
        if (match.isEmpty() && state != null && !state.isBlank()) {
            match = all.stream().filter(r -> r.getState().equalsIgnoreCase(state.trim())).findFirst();
        }
        if (match.isEmpty()) {
            match = all.stream().filter(r -> "ALL_INDIA".equalsIgnoreCase(r.getGeographicScope())
                    || "All India".equalsIgnoreCase(r.getState())).findFirst();
        }

        Map<String, Object> result = new LinkedHashMap<>();
        if (match.isPresent()) {
            RetailPriceRecord r = match.get();
            long ageDays = ChronoUnit.DAYS.between(r.getReportDate(), LocalDate.now());
            result.put("retailPricePerKg", r.getRetailPrice().setScale(2, RoundingMode.HALF_UP));
            result.put("dataType", "ACTUAL_GOVERNMENT");
            result.put("geographicScope", r.getGeographicScope());
            result.put("reportingLocation", r.getCentre() + ", " + r.getState());
            result.put("reportDate", r.getReportDate());
            result.put("sourceName", r.getSourceName());
            result.put("sourceUrl", r.getSourceUrl());
            result.put("freshness", ageDays <= 2 ? "FRESH" : ageDays <= 7 ? "RECENT" : "STALE");
            result.put("isEstimated", false);
        } else {
            BigDecimal markupPct = estimateProvisionalMarkupPct(commodity);
            BigDecimal estimated = (mandiPerKg != null && mandiPerKg.compareTo(BigDecimal.ZERO) > 0)
                    ? mandiPerKg.multiply(BigDecimal.ONE.add(markupPct.divide(BigDecimal.valueOf(100), 4, RoundingMode.HALF_UP)))
                        .setScale(2, RoundingMode.HALF_UP)
                    : null;
            result.put("retailPricePerKg", estimated);
            result.put("dataType", "ESTIMATED");
            result.put("geographicScope", "FALLBACK_MARKUP");
            result.put("reportingLocation", "Provisional estimate (+" + markupPct.stripTrailingZeros().toPlainString() + "% category markup)");
            result.put("reportDate", null);
            result.put("sourceName", "PROVISIONAL_MARKUP_MODEL");
            result.put("sourceUrl", null);
            result.put("freshness", "ESTIMATED");
            result.put("isEstimated", true);
        }
        return result;
    }

    public Map<String, Object> buildFarmerRecommendation(
            String commodity, String state, String district, BigDecimal mandiPerKg, BigDecimal proposedFarmerPricePerKg
    ) {
        Map<String, Object> retail = resolveRetailBenchmark(commodity, state, district, mandiPerKg);
        BigDecimal retailPerKg = (BigDecimal) retail.get("retailPricePerKg");

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("commodity", commodity);
        res.put("state", state != null ? state : "Karnataka");
        res.put("district", district != null ? district : "All Districts");
        res.put("mandiReferencePerKg", mandiPerKg);
        res.put("retailBenchmark", retail);

        if (mandiPerKg == null || mandiPerKg.compareTo(BigDecimal.ZERO) <= 0 || retailPerKg == null) {
            res.put("available", false);
            res.put("message", "Insufficient mandi or retail reference data for this crop.");
            return res;
        }

        boolean discrepancy = retailPerKg.compareTo(mandiPerKg) < 0;
        res.put("retailBelowMandiDiscrepancy", discrepancy);
        if (discrepancy) {
            res.put("available", true);
            res.put("advisoryWarning", "Data quality alert: reported retail price (₹" + retailPerKg
                    + "/kg) is below mandi reference (₹" + mandiPerKg + "/kg). Values were NOT silently reversed; verify source units and dates.");
            return res;
        }

        BigDecimal sweetSpot = mandiPerKg.add(retailPerKg).divide(BigDecimal.valueOf(2), 2, RoundingMode.HALF_UP);
        res.put("available", true);
        res.put("recommendedMinPerKg", mandiPerKg);
        res.put("recommendedMaxPerKg", retailPerKg);
        res.put("sweetSpotPerKg", sweetSpot);
        res.put("advisoryOnly", true);

        if (proposedFarmerPricePerKg != null && proposedFarmerPricePerKg.compareTo(BigDecimal.ZERO) > 0) {
            res.put("proposedFarmerPricePerKg", proposedFarmerPricePerKg);
            res.put("customerSavingsVsRetailPerKg", retailPerKg.subtract(proposedFarmerPricePerKg).setScale(2, RoundingMode.HALF_UP));
            res.put("farmerGainVsMandiPerKg", proposedFarmerPricePerKg.subtract(mandiPerKg).setScale(2, RoundingMode.HALF_UP));
            if (proposedFarmerPricePerKg.compareTo(mandiPerKg) < 0) {
                res.put("advisoryWarning", "Advisory: Your selected price (₹" + proposedFarmerPricePerKg
                        + "/kg) is below the mandi reference (₹" + mandiPerKg + "/kg). You may earn less than nearby APMC modal rates.");
            }
        }
        return res;
    }

    public List<Map<String, Object>> compareAll(String district) {
        Map<String, Object> mandi = analyticsService.getMarketPrices(district);
        @SuppressWarnings("unchecked")
        List<Map<String, Object>> summaries = (List<Map<String, Object>>) mandi.getOrDefault("cropSummaries", List.of());
        List<Map<String, Object>> comparisons = new ArrayList<>();
        for (Map<String, Object> c : summaries) {
            String crop = String.valueOf(c.get("cropName"));
            BigDecimal mandiKg = toBigDecimal(c.get("medianPricePerKg"));
            comparisons.add(buildFarmerRecommendation(crop, "Karnataka", district, mandiKg, null));
        }
        return comparisons;
    }

    public Map<String, Object> getSyncStatusSummary() {
        List<MarketPrice> liveRows = marketPriceRepository != null
                ? marketPriceRepository.findAllByOrderByPriceDateAsc().stream().filter(m -> !m.isDemoData()).toList()
                : List.of();
        long statesCovered = liveRows.stream().map(MarketPrice::getState).filter(Objects::nonNull).distinct().count();
        long marketsCovered = liveRows.stream().map(MarketPrice::getMarketName).filter(Objects::nonNull).distinct().count();
        long historicalDatesCount = liveRows.stream().map(MarketPrice::getPriceDate).filter(Objects::nonNull).distinct().count();
        LocalDate earliestDate = liveRows.stream().map(MarketPrice::getPriceDate).filter(Objects::nonNull).min(LocalDate::compareTo).orElse(null);
        LocalDate latestDate = liveRows.stream().map(MarketPrice::getPriceDate).filter(Objects::nonNull).max(LocalDate::compareTo).orElse(null);

        Map<String, Object> status = new LinkedHashMap<>();
        status.put("checkedAt", Instant.now());
        status.put("timezone", "Asia/Kolkata");
        status.put("schedule", List.of("06:00 IST (Daily Fetch)", "19:00 IST (Retry Missing/Failed)"));
        status.put("totalLiveRecords", liveRows.size());
        status.put("statesCovered", statesCovered);
        status.put("marketsCovered", marketsCovered);
        status.put("historicalDatesCount", historicalDatesCount);
        status.put("earliestReportDate", earliestDate);
        status.put("latestReportDate", latestDate);
        status.put("agmarknetLastLog", syncLogRepository.findTopBySourceNameOrderByStartedAtDesc("AGMARKNET").orElse(null));
        status.put("docaLastLog", syncLogRepository.findTopBySourceNameOrderByStartedAtDesc(DocaRetailPriceService.SOURCE_NAME).orElse(null));
        status.put("retailRecordsCount", retailRepository.count());
        status.put("docaAccessNote", "fcainfoweb.nic.in has no public API/download endpoint; use CSV import via POST /api/admin/prices/import-retail-csv.");
        return status;
    }

    public BigDecimal estimateProvisionalMarkupPct(String cropName) {
        if (cropName == null) return BigDecimal.valueOf(22);
        String c = cropName.toLowerCase(Locale.ROOT);
        if (c.contains("tomato") || c.contains("onion") || c.contains("potato") || c.contains("chilli")
                || c.contains("beans") || c.contains("carrot") || c.contains("brinjal") || c.contains("cabbage")
                || c.contains("cauliflower") || c.contains("spinach") || c.contains("capsicum") || c.contains("cucumber")
                || c.contains("okra") || c.contains("bhindi") || c.contains("gourd") || c.contains("drumstick")) {
            return BigDecimal.valueOf(35);
        }
        if (c.contains("mango") || c.contains("banana") || c.contains("grape") || c.contains("apple")
                || c.contains("pomegranate") || c.contains("papaya") || c.contains("coconut") || c.contains("orange")) {
            return BigDecimal.valueOf(32);
        }
        return BigDecimal.valueOf(22);
    }

    private BigDecimal toBigDecimal(Object val) {
        if (val instanceof BigDecimal bd) return bd;
        if (val instanceof Number n) return BigDecimal.valueOf(n.doubleValue());
        return BigDecimal.ZERO;
    }
}
