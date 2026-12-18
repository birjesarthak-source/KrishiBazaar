package com.agribazaar.analytics;

import com.agribazaar.crop.CropListing;
import com.agribazaar.crop.CropListingRepository;
import com.agribazaar.order.Enquiry;
import com.agribazaar.order.EnquiryRepository;
import com.agribazaar.order.Order;
import com.agribazaar.order.OrderItem;
import com.agribazaar.order.OrderRepository;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Provides Agricultural Supply, Demand (actual vs estimated), Market Prices (demo/verified tagged),
 * Price Trends, and Indicative Crop Recommendations.
 */
@Service
public class AnalyticsService {

    private final CropListingRepository listingRepository;
    private final MarketPriceRepository marketPriceRepository;
    private final CropDemandRepository demandRepository;
    private final EnquiryRepository enquiryRepository;
    private final OrderRepository orderRepository;
    private final DataGovMandiService dataGovMandiService;

    public AnalyticsService(
            CropListingRepository listingRepository,
            MarketPriceRepository marketPriceRepository,
            CropDemandRepository demandRepository,
            EnquiryRepository enquiryRepository,
            OrderRepository orderRepository,
            DataGovMandiService dataGovMandiService
    ) {
        this.listingRepository = listingRepository;
        this.marketPriceRepository = marketPriceRepository;
        this.demandRepository = demandRepository;
        this.enquiryRepository = enquiryRepository;
        this.orderRepository = orderRepository;
        this.dataGovMandiService = dataGovMandiService;
    }

    public Map<String, Object> getSupplyAnalytics() {
        List<CropListing> available = listingRepository.findByStatusOrderByCreatedAtDesc("AVAILABLE");

        Map<String, List<CropListing>> byCrop = available.stream()
                .collect(Collectors.groupingBy(CropListing::getCropName));

        List<Map<String, Object>> cropSupply = byCrop.entrySet().stream()
                .map(entry -> {
                    String crop = entry.getKey();
                    List<CropListing> list = entry.getValue();
                    long farmerCount = list.stream().map(c -> c.getFarmer().getId()).distinct().count();
                    BigDecimal totalQty = list.stream().map(CropListing::getQuantityAvailable)
                            .reduce(BigDecimal.ZERO, BigDecimal::add);
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("cropName", crop);
                    row.put("farmerCount", farmerCount);
                    row.put("listingCount", (long) list.size());
                    row.put("totalQuantity", totalQty);
                    row.put("unit", list.get(0).getUnit());
                    return row;
                })
                .sorted((a, b) -> Long.compare(
                        ((Number) b.get("listingCount")).longValue(),
                        ((Number) a.get("listingCount")).longValue()
                ))
                .toList();

        Map<String, List<CropListing>> byRegion = available.stream()
                .collect(Collectors.groupingBy(c -> c.getFarmer().getState() + " - " + c.getFarmer().getDistrict()));

        List<Map<String, Object>> regionalSupply = byRegion.entrySet().stream()
                .map(entry -> {
                    String[] parts = entry.getKey().split(" - ", 2);
                    BigDecimal qty = entry.getValue().stream().map(CropListing::getQuantityAvailable)
                            .reduce(BigDecimal.ZERO, BigDecimal::add);
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("state", parts[0]);
                    row.put("district", parts.length > 1 ? parts[1] : "");
                    row.put("regionLabel", entry.getKey());
                    row.put("listingCount", entry.getValue().size());
                    row.put("totalQuantity", qty);
                    return row;
                })
                .toList();

        return Map.of(
                "dataLabel", "Live Platform Supply (MySQL crop_listings)",
                "totalAvailableListings", available.size(),
                "cropSupply", cropSupply,
                "regionalSupply", regionalSupply
        );
    }

    public Map<String, Object> getDemandAnalytics() {
        List<CropDemand> demandRows = demandRepository.findAllByOrderByEnquiryCountDesc();
        List<Enquiry> enquiries = enquiryRepository.findAll();
        List<Order> orders = orderRepository.findAll();

        // Aggregate live enquiries and orders by crop directly from transactional tables
        Map<String, Long> actualEnquiriesByCrop = enquiries.stream()
                .collect(Collectors.groupingBy(e -> e.getCropListing().getCropName(), Collectors.counting()));

        Map<String, BigDecimal> actualOrderQtyByCrop = new HashMap<>();
        for (Order o : orders) {
            if ("CANCELLED".equalsIgnoreCase(o.getStatus())) continue;
            for (OrderItem item : o.getItems()) {
                actualOrderQtyByCrop.merge(
                        item.getCropListing().getCropName(),
                        item.getQuantity(),
                        BigDecimal::add
                );
            }
        }

        List<Map<String, Object>> actualDemand = demandRows.stream()
                .filter(d -> !d.isEstimatedBaseline())
                .map(d -> {
                    long liveEnq = actualEnquiriesByCrop.getOrDefault(d.getCropName(), 0L);
                    BigDecimal liveOrderQty = actualOrderQtyByCrop.getOrDefault(d.getCropName(), BigDecimal.ZERO);
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("cropName", d.getCropName());
                    row.put("state", d.getState());
                    row.put("searchCount", d.getSearchCount());
                    row.put("enquiryCount", Math.max(d.getEnquiryCount(), liveEnq));
                    row.put("orderQuantityTotal", d.getOrderQuantityTotal().max(liveOrderQty));
                    row.put("sourceType", "ACTUAL_PLATFORM_ACTIVITY");
                    return row;
                })
                .toList();

        List<Map<String, Object>> estimatedDemand = demandRows.stream()
                .filter(CropDemand::isEstimatedBaseline)
                .map(d -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("cropName", d.getCropName());
                    row.put("state", d.getState());
                    row.put("estimatedDemandScore", d.getEstimatedSeasonalDemandScore());
                    row.put("periodLabel", d.getPeriodLabel());
                    row.put("sourceType", "ESTIMATED_SEASONAL_BASELINE");
                    return row;
                })
                .toList();

        return Map.of(
                "actualDemandNote", "Measured from real searches, enquiries, and non-cancelled orders in KrishiBazaar.",
                "estimatedDemandNote", "Indicative seasonal baselines for reference only — clearly separated from actual customer demand.",
                "actualDemand", actualDemand,
                "estimatedDemand", estimatedDemand
        );
    }

    public Map<String, Object> getMarketPrices() {
        dataGovMandiService.ensureLivePricesIfConfigured();
        List<MarketPrice> all = marketPriceRepository.findAllByOrderByPriceDateAsc();
        boolean hasLiveRecords = all.stream().anyMatch(m -> !m.isDemoData());
        List<MarketPrice> activeRows = hasLiveRecords
                ? all.stream().filter(m -> !m.isDemoData()).toList()
                : all;

        Map<String, List<MarketPrice>> byCrop = activeRows.stream()
                .collect(Collectors.groupingBy(MarketPrice::getCropName));

        List<Map<String, Object>> cropSummaries = byCrop.entrySet().stream()
                .map(entry -> {
                    List<MarketPrice> rows = entry.getValue();
                    BigDecimal min = rows.stream().map(MarketPrice::getMinPrice).min(BigDecimal::compareTo).orElse(BigDecimal.ZERO);
                    BigDecimal max = rows.stream().map(MarketPrice::getMaxPrice).max(BigDecimal::compareTo).orElse(BigDecimal.ZERO);
                    BigDecimal sumAvg = rows.stream().map(MarketPrice::getAvgPrice).reduce(BigDecimal.ZERO, BigDecimal::add);
                    BigDecimal avg = sumAvg.divide(BigDecimal.valueOf(rows.size()), 2, RoundingMode.HALF_UP);
                    MarketPrice latest = rows.get(rows.size() - 1);

                    Map<String, Object> item = new LinkedHashMap<>();
                    item.put("cropName", entry.getKey());
                    item.put("avgPrice", avg);
                    item.put("minPrice", min);
                    item.put("maxPrice", max);
                    item.put("unit", latest.getUnit());
                    item.put("latestMarket", latest.getMarketName() + ", " + latest.getState());
                    item.put("latestDate", latest.getPriceDate());
                    item.put("dataSource", latest.getDataSource());
                    item.put("isDemoData", latest.isDemoData());
                    return item;
                })
                .toList();

        Instant lastUpdated = activeRows.stream().map(MarketPrice::getLastUpdated).max(Instant::compareTo).orElse(Instant.now());

        return Map.of(
                "hasLiveRecords", hasLiveRecords,
                "disclaimer", hasLiveRecords
                        ? "Showing live daily mandi prices synced automatically from AGMARKNET (data.gov.in)."
                        : "Demonstration APMC reference prices are clearly tagged with isDemoData=true until DATAGOV_API_KEY is added in backend/src/main/resources/application-local.yml.",
                "lastUpdated", lastUpdated,
                "cropSummaries", cropSummaries,
                "marketComparisons", activeRows
        );
    }

    public Map<String, Object> getPriceTrends(String cropName) {
        List<MarketPrice> records = (cropName != null && !cropName.isBlank())
                ? marketPriceRepository.findByCropNameContainingIgnoreCaseOrderByPriceDateAsc(cropName.trim())
                : marketPriceRepository.findAllByOrderByPriceDateAsc();

        List<Map<String, Object>> points = records.stream().map(r -> {
            Map<String, Object> p = new LinkedHashMap<>();
            p.put("cropName", r.getCropName());
            p.put("marketName", r.getMarketName());
            p.put("state", r.getState());
            p.put("date", r.getPriceDate().toString());
            p.put("minPrice", r.getMinPrice());
            p.put("avgPrice", r.getAvgPrice());
            p.put("maxPrice", r.getMaxPrice());
            p.put("isDemoData", r.isDemoData());
            p.put("dataSource", r.getDataSource());
            return p;
        }).toList();

        return Map.of(
                "cropFilter", cropName != null ? cropName : "ALL",
                "points", points
        );
    }

    public Map<String, Object> getCropRecommendations(String state, String season) {
        List<CropListing> available = listingRepository.findByStatusOrderByCreatedAtDesc("AVAILABLE");
        List<MarketPrice> prices = marketPriceRepository.findAllByOrderByPriceDateAsc();
        List<CropDemand> demands = demandRepository.findAllByOrderByEnquiryCountDesc();

        Map<String, Long> supplyCounts = available.stream()
                .collect(Collectors.groupingBy(CropListing::getCropName, Collectors.counting()));

        Map<String, List<MarketPrice>> priceByCrop = prices.stream()
                .collect(Collectors.groupingBy(MarketPrice::getCropName));

        String targetSeason = (season != null && !season.isBlank()) ? season : detectCurrentSeason();
        String targetState = (state != null && !state.isBlank()) ? state.trim() : "All Regions";

        List<Map<String, Object>> suggestions = new ArrayList<>();
        Set<String> candidateCrops = new LinkedHashSet<>();
        demands.forEach(d -> candidateCrops.add(d.getCropName()));
        priceByCrop.keySet().forEach(candidateCrops::add);

        for (String crop : candidateCrops) {
            long activeSuppliers = supplyCounts.getOrDefault(crop, 0L);
            List<MarketPrice> pList = priceByCrop.getOrDefault(crop, List.of());
            BigDecimal avgMandiPrice = pList.isEmpty()
                    ? BigDecimal.ZERO
                    : pList.get(pList.size() - 1).getAvgPrice();

            String trendDirection = "Stable";
            if (pList.size() >= 2) {
                BigDecimal first = pList.get(0).getAvgPrice();
                BigDecimal last = pList.get(pList.size() - 1).getAvgPrice();
                if (last.compareTo(first) > 0) trendDirection = "Upward";
                else if (last.compareTo(first) < 0) trendDirection = "Softening";
            }

            long totalEnquiries = demands.stream()
                    .filter(d -> d.getCropName().equalsIgnoreCase(crop))
                    .mapToLong(CropDemand::getEnquiryCount)
                    .sum();

            String rationale = String.format(
                    "Observed enquiries: %d | Active listings: %d | Reference price trend: %s (%s). Suitable for evaluation in %s during %s.",
                    totalEnquiries,
                    activeSuppliers,
                    trendDirection,
                    avgMandiPrice.compareTo(BigDecimal.ZERO) > 0 ? "₹" + avgMandiPrice + "/quintal" : "check local rate",
                    targetState,
                    targetSeason
            );

            Map<String, Object> rec = new LinkedHashMap<>();
            rec.put("cropName", crop);
            rec.put("indicativeTrend", trendDirection);
            rec.put("activeSuppliers", activeSuppliers);
            rec.put("observedEnquiries", totalEnquiries);
            rec.put("referenceAvgPrice", avgMandiPrice);
            rec.put("seasonContext", targetSeason);
            rec.put("rationale", rationale);
            suggestions.add(rec);
        }

        return Map.of(
                "indicativeOnly", true,
                "disclaimer", "These suggestions are indicative informational insights only and do not guarantee profit. Farmers should evaluate local weather, soil health, irrigation/water availability, and cultivation input costs before sowing.",
                "stateContext", targetState,
                "seasonContext", targetSeason,
                "recommendations", suggestions.stream().limit(6).toList()
        );
    }

    private String detectCurrentSeason() {
        int month = LocalDate.now().getMonthValue();
        if (month >= 6 && month <= 10) return "Kharif";
        if (month >= 11 || month <= 3) return "Rabi";
        return "Zaid (Summer)";
    }
}
