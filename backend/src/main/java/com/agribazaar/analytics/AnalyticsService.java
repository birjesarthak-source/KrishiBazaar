package com.agribazaar.analytics;

import com.agribazaar.crop.CropListing;
import com.agribazaar.crop.CropListingRepository;
import com.agribazaar.order.Enquiry;
import com.agribazaar.order.EnquiryRepository;
import com.agribazaar.order.Order;
import com.agribazaar.order.OrderItem;
import com.agribazaar.order.OrderRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

/**
 * Karnataka-scoped Agricultural Analytics Engine combining:
 * 1. Live AGMARKNET mandi prices (with outlier filtering, IQR trimming, and median stats)
 * 2. Live Open-Meteo 7-day weather & ET0 advisory for all 31 Karnataka districts
 * 3. Platform supply & demand signals normalized to kg for apples-to-apples farm-vs-mandi comparison
 * 4. District-specific agro-climatic crop scoring & transparent human-readable recommendations
 */
@Service
public class AnalyticsService {

    private static final BigDecimal MIN_VALID_MODAL_PRICE = BigDecimal.valueOf(50);
    private static final BigDecimal MAX_VALID_MODAL_PRICE = BigDecimal.valueOf(500000);

    private final CropListingRepository listingRepository;
    private final MarketPriceRepository marketPriceRepository;
    private final CropDemandRepository demandRepository;
    private final EnquiryRepository enquiryRepository;
    private final OrderRepository orderRepository;
    private final DataGovMandiService dataGovMandiService;
    private final WeatherAdvisoryService weatherAdvisoryService;
    private final String defaultState;
    private final String defaultDistrict;
    private final boolean strictScope;

    public AnalyticsService(
            CropListingRepository listingRepository,
            MarketPriceRepository marketPriceRepository,
            CropDemandRepository demandRepository,
            EnquiryRepository enquiryRepository,
            OrderRepository orderRepository,
            DataGovMandiService dataGovMandiService,
            WeatherAdvisoryService weatherAdvisoryService,
            @Value("${app.region.default-state:Karnataka}") String defaultState,
            @Value("${app.region.default-district:Kolar}") String defaultDistrict,
            @Value("${app.region.strict-scope:true}") boolean strictScope
    ) {
        this.listingRepository = listingRepository;
        this.marketPriceRepository = marketPriceRepository;
        this.demandRepository = demandRepository;
        this.enquiryRepository = enquiryRepository;
        this.orderRepository = orderRepository;
        this.dataGovMandiService = dataGovMandiService;
        this.weatherAdvisoryService = weatherAdvisoryService;
        this.defaultState = (defaultState == null || defaultState.isBlank()) ? "Karnataka" : defaultState.trim();
        this.defaultDistrict = (defaultDistrict == null || defaultDistrict.isBlank()) ? "Kolar" : defaultDistrict.trim();
        this.strictScope = strictScope;
    }

    public Map<String, Object> getSupplyAnalytics() {
        List<CropListing> allAvailable = listingRepository.findByStatusOrderByCreatedAtDesc("AVAILABLE");
        List<CropListing> available = filterListingsByScope(allAvailable);

        Map<String, List<CropListing>> byCrop = available.stream()
                .collect(Collectors.groupingBy(CropListing::getCropName));

        List<Map<String, Object>> cropSupply = byCrop.entrySet().stream()
                .map(entry -> {
                    String crop = entry.getKey();
                    List<CropListing> list = entry.getValue();
                    long farmerCount = list.stream().map(c -> c.getFarmer().getId()).distinct().count();
                    BigDecimal totalQtyKg = list.stream()
                            .map(c -> toKg(c.getQuantityAvailable(), c.getUnit()))
                            .reduce(BigDecimal.ZERO, BigDecimal::add);
                    BigDecimal avgFarmPricePerKg = computeAvgFarmPricePerKg(list);

                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("cropName", crop);
                    row.put("farmerCount", farmerCount);
                    row.put("listingCount", (long) list.size());
                    row.put("totalQuantity", totalQtyKg.setScale(1, RoundingMode.HALF_UP));
                    row.put("unit", "kg");
                    row.put("avgFarmPricePerKg", avgFarmPricePerKg);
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
                    BigDecimal qtyKg = entry.getValue().stream()
                            .map(c -> toKg(c.getQuantityAvailable(), c.getUnit()))
                            .reduce(BigDecimal.ZERO, BigDecimal::add);
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("state", parts[0]);
                    row.put("district", parts.length > 1 ? parts[1] : "");
                    row.put("regionLabel", entry.getKey());
                    row.put("listingCount", entry.getValue().size());
                    row.put("totalQuantity", qtyKg.setScale(1, RoundingMode.HALF_UP));
                    row.put("unit", "kg");
                    return row;
                })
                .sorted((a, b) -> Integer.compare(
                        ((Number) b.get("listingCount")).intValue(),
                        ((Number) a.get("listingCount")).intValue()
                ))
                .toList();

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("regionScope", defaultState);
        res.put("dataLabel", "Live Platform Supply (" + defaultState + " crop_listings, normalized to kg)");
        res.put("totalAvailableListings", available.size());
        res.put("totalPlatformListingsAllIndia", allAvailable.size());
        res.put("cropSupply", cropSupply);
        res.put("regionalSupply", regionalSupply);
        return res;
    }

    public Map<String, Object> getDemandAnalytics() {
        List<CropDemand> demandRows = demandRepository.findAllByOrderByEnquiryCountDesc();
        List<Enquiry> enquiries = enquiryRepository.findAll();
        List<Order> orders = orderRepository.findAll();

        Map<String, Long> actualEnquiriesByCrop = enquiries.stream()
                .filter(e -> !strictScope || matchesState(e.getCropListing().getFarmer().getState()))
                .collect(Collectors.groupingBy(e -> e.getCropListing().getCropName(), Collectors.counting()));

        Map<String, BigDecimal> actualOrderQtyByCrop = new HashMap<>();
        for (Order o : orders) {
            if ("CANCELLED".equalsIgnoreCase(o.getStatus())) continue;
            for (OrderItem item : o.getItems()) {
                if (strictScope && !matchesState(item.getCropListing().getFarmer().getState())) continue;
                actualOrderQtyByCrop.merge(
                        item.getCropListing().getCropName(),
                        toKg(item.getQuantity(), item.getCropListing().getUnit()),
                        BigDecimal::add
                );
            }
        }

        // Aggregate actual searches across English, Kannada, and Hindi into one canonical crop name
        Map<String, Long> searchesByCanonical = new LinkedHashMap<>();
        Map<String, Long> enquiriesByCanonical = new LinkedHashMap<>();
        Map<String, BigDecimal> orderQtyByCanonical = new HashMap<>();

        for (CropDemand d : demandRows) {
            if (d.isEstimatedBaseline()) continue;
            if (strictScope && !matchesState(d.getState()) && !"All India".equalsIgnoreCase(d.getState())) continue;
            String canonical = canonicalizeCropName(d.getCropName());
            if (d.getSearchCount() > 0) {
                searchesByCanonical.merge(canonical, d.getSearchCount(), Long::sum);
            }
            if (d.getEnquiryCount() > 0) {
                enquiriesByCanonical.merge(canonical, d.getEnquiryCount(), Long::sum);
            }
            if (d.getOrderQuantityTotal() != null && d.getOrderQuantityTotal().compareTo(BigDecimal.ZERO) > 0) {
                orderQtyByCanonical.merge(canonical, d.getOrderQuantityTotal(), BigDecimal::add);
            }
        }
        for (Map.Entry<String, Long> e : actualEnquiriesByCrop.entrySet()) {
            String canonical = canonicalizeCropName(e.getKey());
            enquiriesByCanonical.merge(canonical, e.getValue(), Math::max);
        }
        for (Map.Entry<String, BigDecimal> e : actualOrderQtyByCrop.entrySet()) {
            String canonical = canonicalizeCropName(e.getKey());
            orderQtyByCanonical.merge(canonical, e.getValue(), BigDecimal::max);
        }

        // Only include crops that were actually searched (searchCount > 0), deduplicated across languages!
        List<Map<String, Object>> actualDemand = searchesByCanonical.entrySet().stream()
                .filter(e -> e.getValue() > 0)
                .sorted((a, b) -> Long.compare(b.getValue(), a.getValue()))
                .map(e -> {
                    String canonical = e.getKey();
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("cropName", canonical);
                    row.put("state", defaultState);
                    row.put("searchCount", e.getValue());
                    row.put("enquiryCount", enquiriesByCanonical.getOrDefault(canonical, 0L));
                    row.put("orderQuantityTotal", orderQtyByCanonical.getOrDefault(canonical, BigDecimal.ZERO));
                    row.put("sourceType", "ACTUAL_PLATFORM_ACTIVITY");
                    return row;
                })
                .toList();

        List<Map<String, Object>> estimatedDemand = demandRows.stream()
                .filter(CropDemand::isEstimatedBaseline)
                .map(d -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("cropName", d.getCropName());
                    row.put("state", defaultState);
                    row.put("estimatedDemandScore", d.getEstimatedSeasonalDemandScore());
                    row.put("periodLabel", d.getPeriodLabel());
                    row.put("sourceType", "ESTIMATED_SEASONAL_BASELINE");
                    return row;
                })
                .toList();

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("regionScope", defaultState);
        res.put("actualDemandNote", "Measured strictly from real searches, enquiries, and non-cancelled orders in " + defaultState + ".");
        res.put("estimatedDemandNote", "Indicative seasonal baselines for reference only — never mixed into actual demand.");
        res.put("actualDemand", actualDemand);
        res.put("estimatedDemand", estimatedDemand);
        return res;
    }

    public Map<String, Object> getMarketPrices() {
        return getMarketPrices(null);
    }

    public Map<String, Object> getMarketPrices(String district) {
        dataGovMandiService.ensureLivePricesIfConfigured();
        List<MarketPrice> stateRows = getFilteredValidMarketPrices();
        String requestedDistrict = (district != null && !district.isBlank()) ? district.trim() : null;
        List<MarketPrice> districtRows = requestedDistrict != null
                ? stateRows.stream().filter(m -> matchesDistrictMarket(m.getMarketName(), requestedDistrict)).toList()
                : stateRows;
        boolean hasDistrictMatches = requestedDistrict != null && !districtRows.isEmpty();
        List<MarketPrice> activeRows = hasDistrictMatches ? districtRows : stateRows;
        boolean hasLiveRecords = activeRows.stream().anyMatch(m -> !m.isDemoData());

        Map<String, BigDecimal> stateMedianByCrop = stateRows.stream()
                .collect(Collectors.groupingBy(MarketPrice::getCropName))
                .entrySet().stream()
                .collect(Collectors.toMap(
                        Map.Entry::getKey,
                        e -> computeMedian(trimOutliersIqr(e.getValue().stream().map(MarketPrice::getAvgPrice).sorted().toList()))
                ));

        Map<String, List<MarketPrice>> byCrop = activeRows.stream()
                .collect(Collectors.groupingBy(MarketPrice::getCropName));

        List<Map<String, Object>> cropSummaries = byCrop.entrySet().stream()
                .map(entry -> {
                    List<MarketPrice> rows = entry.getValue();
                    List<BigDecimal> modals = rows.stream()
                            .map(MarketPrice::getAvgPrice)
                            .sorted()
                            .toList();
                    List<BigDecimal> trimmed = trimOutliersIqr(modals);

                    BigDecimal median = computeMedian(trimmed);
                    BigDecimal min = rows.stream().map(MarketPrice::getMinPrice).min(BigDecimal::compareTo).orElse(BigDecimal.ZERO);
                    BigDecimal max = rows.stream().map(MarketPrice::getMaxPrice).max(BigDecimal::compareTo).orElse(BigDecimal.ZERO);
                    BigDecimal avg = trimmed.stream().reduce(BigDecimal.ZERO, BigDecimal::add)
                            .divide(BigDecimal.valueOf(Math.max(1, trimmed.size())), 2, RoundingMode.HALF_UP);
                    BigDecimal medianPerKg = median.divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
                    BigDecimal retailMarkupPct = estimateRetailMarkupPct(entry.getKey());
                    BigDecimal retailPricePerKg = medianPerKg
                            .multiply(BigDecimal.ONE.add(retailMarkupPct.divide(BigDecimal.valueOf(100), 4, RoundingMode.HALF_UP)))
                            .setScale(2, RoundingMode.HALF_UP);
                    BigDecimal retailPriceQtl = retailPricePerKg.multiply(BigDecimal.valueOf(100)).setScale(2, RoundingMode.HALF_UP);
                    BigDecimal farmerOptimalPerKg = medianPerKg.add(retailPricePerKg)
                            .divide(BigDecimal.valueOf(2), 2, RoundingMode.HALF_UP);
                    BigDecimal farmerProfitPct = retailMarkupPct.divide(BigDecimal.valueOf(2), 1, RoundingMode.HALF_UP);
                    BigDecimal stateMedian = stateMedianByCrop.getOrDefault(entry.getKey(), median);
                    BigDecimal stateMedianPerKg = stateMedian.divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);

                    // Pick the most recent APMC row (preferring district match, closest to median modal price)
                    // instead of blindly taking the last row (which previously favored Bangarapet).
                    MarketPrice representative = rows.stream()
                            .sorted(Comparator
                                    .comparing(MarketPrice::getPriceDate, Comparator.nullsLast(Comparator.reverseOrder()))
                                    .thenComparing(m -> m.getAvgPrice().subtract(median).abs()))
                            .findFirst()
                            .orElse(rows.get(0));
                    long distinctMarkets = rows.stream().map(MarketPrice::getMarketName).distinct().count();
                    long ageDays = representative.getPriceDate() != null
                            ? java.time.temporal.ChronoUnit.DAYS.between(representative.getPriceDate(), LocalDate.now())
                            : 999;
                    String reliabilityLabel = (distinctMarkets == 0)
                            ? "No matching data"
                            : (ageDays > 7)
                                ? "Stale data"
                                : (ageDays <= 2 && distinctMarkets >= 3)
                                    ? "Recent data"
                                    : "Limited data";

                    Map<String, Object> item = new LinkedHashMap<>();
                    item.put("cropName", entry.getKey());
                    item.put("avgPrice", avg);
                    item.put("medianPrice", median);
                    item.put("medianPricePerKg", medianPerKg);
                    item.put("priceScope", hasDistrictMatches ? "DISTRICT" : "STATE_FALLBACK");
                    item.put("priceMethod", "IQR-Trimmed Median");
                    item.put("reliabilityLabel", reliabilityLabel);
                    item.put("ageDays", ageDays);
                    item.put("district", requestedDistrict != null ? requestedDistrict : defaultState);
                    item.put("minPrice", min);
                    item.put("maxPrice", max);
                    item.put("marketCount", distinctMarkets);
                    item.put("sampleCount", rows.size());
                    item.put("unit", representative.getUnit());
                    item.put("latestMarket", representative.getMarketName() + ", " + representative.getState());
                    item.put("latestDate", representative.getPriceDate());
                    item.put("dataSource", representative.getDataSource());
                    item.put("isDemoData", representative.isDemoData());
                    item.put("trendDirection", computeTrendDirection(rows));
                    return item;
                })
                .sorted(Comparator.comparingLong(m -> -((Number) m.get("sampleCount")).longValue()))
                .toList();

        Instant lastUpdated = activeRows.stream().map(MarketPrice::getLastUpdated).max(Instant::compareTo).orElse(Instant.now());

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("regionScope", defaultState);
        res.put("district", requestedDistrict != null ? requestedDistrict : "All Districts");
        res.put("priceScope", hasDistrictMatches ? "DISTRICT" : "STATE_FALLBACK");
        res.put("districtMatchCount", districtRows.size());
        res.put("hasLiveRecords", hasLiveRecords);
        res.put("totalRecords", activeRows.size());
        res.put("distinctMarkets", activeRows.stream().map(MarketPrice::getMarketName).distinct().count());
        res.put("disclaimer", hasDistrictMatches
                ? "Showing district-specific live AGMARKNET mandi prices for " + requestedDistrict + " (" + districtRows.size() + " quotes), outlier-cleaned with IQR trimming."
                : (hasLiveRecords
                    ? "Showing verified live daily mandi prices from AGMARKNET (data.gov.in) for " + defaultState + ", outlier-cleaned with IQR trimming."
                    : "Demonstration APMC reference prices (isDemoData=true) shown until DATAGOV_API_KEY is configured."));
        res.put("lastUpdated", lastUpdated);
        res.put("cropSummaries", cropSummaries);
        res.put("marketComparisons", activeRows);
        return res;
    }

    public Map<String, Object> getPriceTrends(String cropName) {
        return getPriceTrends(cropName, null, 30);
    }

    public Map<String, Object> getPriceTrends(String cropName, String district) {
        return getPriceTrends(cropName, district, 30);
    }

    public Map<String, Object> getPriceTrends(String cropName, String district, int days) {
        List<MarketPrice> records = getFilteredValidMarketPrices();
        String requestedDistrict = (district != null && !district.isBlank()) ? district.trim() : null;
        if (requestedDistrict != null) {
            List<MarketPrice> distRecords = records.stream()
                    .filter(r -> matchesDistrictMarket(r.getMarketName(), requestedDistrict))
                    .toList();
            if (!distRecords.isEmpty()) {
                records = distRecords;
            }
        }
        if (cropName != null && !cropName.isBlank()) {
            String filter = cropName.trim().toLowerCase(Locale.ROOT);
            records = records.stream()
                    .filter(r -> r.getCropName() != null && r.getCropName().toLowerCase(Locale.ROOT).contains(filter))
                    .toList();
        }

        int safeDays = (days == 7 || days == 30 || days == 90) ? days : 30;
        LocalDate cutoff = LocalDate.now().minusDays(safeDays);
        List<MarketPrice> windowRecords = records.stream()
                .filter(r -> r.getPriceDate() != null && !r.getPriceDate().isBefore(cutoff))
                .toList();
        if (!windowRecords.isEmpty()) {
            records = windowRecords;
        }

        // Check whether all filtered observations fall on the same date; if so, label by IST time (HH:mm)!
        long distinctDateCount = records.stream().map(MarketPrice::getPriceDate).filter(Objects::nonNull).distinct().count();
        boolean singleDateMode = distinctDateCount <= 1;
        java.time.format.DateTimeFormatter timeFmt = java.time.format.DateTimeFormatter.ofPattern("HH:mm")
                .withZone(java.time.ZoneId.of("Asia/Kolkata"));
        java.time.format.DateTimeFormatter dtFmt = java.time.format.DateTimeFormatter.ofPattern("dd MMM HH:mm")
                .withZone(java.time.ZoneId.of("Asia/Kolkata"));

        // Group strictly by price_date (or by minute timestamp when singleDateMode is true!)
        Map<String, List<MarketPrice>> grouped = new TreeMap<>();
        for (MarketPrice r : records) {
            if (r.getPriceDate() == null) continue;
            Instant ts = r.getRetrievedAt() != null ? r.getRetrievedAt() : r.getLastUpdated();
            String key = singleDateMode && ts != null
                    ? r.getPriceDate() + "T" + timeFmt.format(ts)
                    : r.getPriceDate().toString();
            grouped.computeIfAbsent(key, k -> new ArrayList<>()).add(r);
        }

        double alpha = 0.35;
        double ema = -1;
        List<Map<String, Object>> points = new ArrayList<>();
        for (Map.Entry<String, List<MarketPrice>> entry : grouped.entrySet()) {
            List<MarketPrice> dayRows = entry.getValue();
            LocalDate obsDate = dayRows.get(0).getPriceDate();
            Instant obsTs = dayRows.get(0).getRetrievedAt() != null
                    ? dayRows.get(0).getRetrievedAt()
                    : dayRows.get(0).getLastUpdated();
            String timeLabel = obsTs != null ? timeFmt.format(obsTs) : "00:00";
            String dateTimeLabel = obsTs != null ? dtFmt.format(obsTs) : obsDate.toString();

            List<BigDecimal> modals = dayRows.stream().map(MarketPrice::getAvgPrice).sorted().toList();
            List<BigDecimal> trimmed = trimOutliersIqr(modals);
            BigDecimal medianQtl = computeMedian(trimmed);
            BigDecimal minQtl = dayRows.stream().map(MarketPrice::getMinPrice).min(BigDecimal::compareTo).orElse(medianQtl);
            BigDecimal maxQtl = dayRows.stream().map(MarketPrice::getMaxPrice).max(BigDecimal::compareTo).orElse(medianQtl);
            BigDecimal medianKg = medianQtl.divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
            BigDecimal minKg = minQtl.divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
            BigDecimal maxKg = maxQtl.divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);

            double val = medianKg.doubleValue();
            ema = (ema < 0) ? val : (alpha * val + (1 - alpha) * ema);

            Map<String, Object> p = new LinkedHashMap<>();
            p.put("date", obsDate.toString());
            p.put("timeLabel", timeLabel + " IST");
            p.put("dateTimeLabel", dateTimeLabel + " IST");
            p.put("axisLabel", singleDateMode ? (timeLabel + " IST") : obsDate.toString());
            p.put("minPrice", minQtl);
            p.put("avgPrice", medianQtl);
            p.put("maxPrice", maxQtl);
            p.put("minPricePerKg", minKg);
            p.put("avgPricePerKg", medianKg);
            p.put("maxPricePerKg", maxKg);
            p.put("emaPricePerKg", BigDecimal.valueOf(ema).setScale(2, RoundingMode.HALF_UP));
            p.put("marketCount", dayRows.stream().map(MarketPrice::getMarketName).distinct().count());
            p.put("observationCount", dayRows.size());
            p.put("isDemoData", dayRows.stream().allMatch(MarketPrice::isDemoData));
            points.add(p);
        }

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("regionScope", defaultState);
        res.put("district", requestedDistrict != null ? requestedDistrict : "All Districts");
        res.put("cropFilter", cropName != null ? cropName : "ALL");
        res.put("days", safeDays);
        res.put("singleDateMode", singleDateMode);
        res.put("distinctDates", distinctDateCount);
        res.put("points", points);
        return res;
    }

    /**
     * Normalizes crop search terms across English, Kannada, and Hindi into one canonical crop name.
     */
    private String canonicalizeCropName(String raw) {
        if (raw == null || raw.isBlank()) return "Unknown";
        String n = raw.trim().toLowerCase(Locale.ROOT);
        if (n.contains("tomato") || n.contains("ಟೊಮ್ಯಾಟೊ") || n.contains("ಟೊಮೆಟೊ") || n.contains("टमाटर")) return "Tomato";
        if (n.contains("onion") || n.contains("ಈರುಳ್ಳಿ") || n.contains("प्याज") || n.contains("कांदा")) return "Onion";
        if (n.contains("potato") || n.contains("ಆಲೂಗಡ್ಡೆ") || n.contains("आलू")) return "Potato";
        if (n.contains("ragi") || n.contains("finger millet") || n.contains("ರಾಗಿ") || n.contains("रागी")) return "Ragi";
        if (n.contains("chilli") || n.contains("chili") || n.contains("ಮೆಣಸಿನಕಾಯಿ") || n.contains("मिर्च")) return "Chilli";
        if (n.contains("paddy") || n.contains("rice") || n.contains("ಅಕ್ಕಿ") || n.contains("ಭತ್ತ") || n.contains("चावल") || n.contains("धान")) return "Paddy / Rice";
        if (n.contains("groundnut") || n.contains("peanut") || n.contains("ಶೇಂಗಾ") || n.contains("ಕಡಲೆಕಾಯಿ") || n.contains("मूंगफली")) return "Groundnut";
        if (n.contains("banana") || n.contains("ಬಾಳೆಹಣ್ಣು") || n.contains("केला")) return "Banana";
        if (n.contains("mango") || n.contains("ಮಾವಿನಹಣ್ಣು") || n.contains("आम")) return "Mango";
        if (n.contains("bean") || n.contains("ಬೀನ್ಸ್") || n.contains("फलियाँ")) return "Beans";
        if (n.contains("carrot") || n.contains("ಕ್ಯಾರೆಟ್") || n.contains("गाजर")) return "Carrot";
        if (n.contains("ginger") || n.contains("ಶುಂಠಿ") || n.contains("अदरक")) return "Ginger";
        if (n.contains("coconut") || n.contains("ತೆಂಗಿನಕಾಯಿ") || n.contains("नारियल")) return "Coconut";
        if (n.contains("maize") || n.contains("corn") || n.contains("ಮೆಕ್ಕೆಜೋಳ") || n.contains("मक्का")) return "Maize";
        if (n.contains("wheat") || n.contains("ಗೋಧಿ") || n.contains("गेहूं")) return "Wheat";
        if (n.contains("toor") || n.contains("red gram") || n.contains("ತೊಗರಿ") || n.contains("अरहर") || n.contains("तूर")) return "Toor Dal";
        if (n.contains("bengal gram") || n.contains("chana") || n.contains("ಕಡಲೆ") || n.contains("चना")) return "Bengal Gram";
        return raw.trim();
    }

    private BigDecimal estimateRetailMarkupPct(String cropName) {
        if (cropName == null) return BigDecimal.valueOf(28);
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

    private boolean matchesDistrictMarket(String marketName, String district) {
        if (marketName == null || district == null || district.isBlank()) return false;
        String m = marketName.toLowerCase(Locale.ROOT);
        String d = district.toLowerCase(Locale.ROOT).trim();
        if (m.contains(d)) return true;
        // Handle common Karnataka district/APMC aliases
        if (d.contains("bengaluru") && (m.contains("bangalore") || m.contains("yeshwanthpur") || m.contains("binny") || m.contains("hoskote") || m.contains("doddaballapur"))) return true;
        if (d.contains("mysuru") && (m.contains("mysore") || m.contains("nanjangud") || m.contains("hunsur") || m.contains("t.narasipura"))) return true;
        if (d.contains("dharwad") && (m.contains("hubli") || m.contains("hubballi") || m.contains("kalghatgi") || m.contains("kundgol"))) return true;
        if (d.contains("belagavi") && (m.contains("belgaum") || m.contains("gokak") || m.contains("bailhongal") || m.contains("athani") || m.contains("sankeshwar"))) return true;
        if (d.contains("kalaburagi") && (m.contains("gulbarga") || m.contains("sedam") || m.contains("aland") || m.contains("chittapur"))) return true;
        if (d.contains("shivamogga") && (m.contains("shimoga") || m.contains("bhadravathi") || m.contains("sagar") || m.contains("shikaripura"))) return true;
        if (d.contains("tumakuru") && (m.contains("tumkur") || m.contains("tiptur") || m.contains("sira") || m.contains("gubbi"))) return true;
        if (d.contains("ballari") && (m.contains("bellary") || m.contains("hospet") || m.contains("siruguppa"))) return true;
        if (d.contains("vijayapura") && (m.contains("bijapur") || m.contains("indi") || m.contains("sindgi"))) return true;
        if (d.contains("chikkamagaluru") && (m.contains("chikmagalur") || m.contains("kadur") || m.contains("tarikere"))) return true;
        if (d.contains("haveri") && (m.contains("byadgi") || m.contains("ranebennur") || m.contains("shiggaon"))) return true;
        if (d.contains("kolar") && (m.contains("malur") || m.contains("mulbagal") || m.contains("bangarpet") || m.contains("srinivaspur"))) return true;
        if (d.contains("chikkaballapur") && (m.contains("chintamani") || m.contains("sidlaghatta") || m.contains("bagerpalli") || m.contains("gauribidanur"))) return true;
        if (d.contains("dakshina kannada") && (m.contains("mangalore") || m.contains("mangaluru") || m.contains("puttur") || m.contains("bantwal"))) return true;
        if (d.contains("uttara kannada") && (m.contains("sirsi") || m.contains("karwar") || m.contains("kumta") || m.contains("yellapur"))) return true;
        return false;
    }

    public Map<String, Object> getCropRecommendations(String state, String season, String district) {
        KarnatakaAgroProfile.DistrictProfile dp = KarnatakaAgroProfile.resolve(
                (district != null && !district.isBlank()) ? district : defaultDistrict
        );
        String targetSeason = (season != null && !season.isBlank()) ? season : detectCurrentSeason();
        String targetState = (state != null && !state.isBlank()) ? state.trim() : defaultState;

        List<CropListing> available = filterListingsByScope(listingRepository.findByStatusOrderByCreatedAtDesc("AVAILABLE"));
        List<MarketPrice> validPrices = getFilteredValidMarketPrices();
        List<CropDemand> demands = demandRepository.findAllByOrderByEnquiryCountDesc();
        Map<String, Object> weather = weatherAdvisoryService.getAgroWeather(targetState, dp.name());

        Map<String, Long> supplyCounts = available.stream()
                .collect(Collectors.groupingBy(c -> c.getCropName().toLowerCase(Locale.ROOT), Collectors.counting()));

        Map<String, List<MarketPrice>> priceByCrop = validPrices.stream()
                .collect(Collectors.groupingBy(m -> m.getCropName().toLowerCase(Locale.ROOT)));

        List<String> seasonalForDistrict = dp.seasonalCrops().getOrDefault(targetSeason, dp.signatureCrops());
        Set<String> candidateCrops = new LinkedHashSet<>();
        candidateCrops.addAll(seasonalForDistrict);
        candidateCrops.addAll(dp.signatureCrops());

        // Add high-coverage live AGMARKNET crops only as secondary candidates
        validPrices.stream()
                .collect(Collectors.groupingBy(MarketPrice::getCropName, Collectors.counting()))
                .entrySet().stream()
                .sorted((a, b) -> Long.compare(b.getValue(), a.getValue()))
                .limit(5)
                .forEach(e -> candidateCrops.add(e.getKey()));

        double avgMaxTemp = toDouble(weather.get("avgMaxTempC"), 29.0);
        double rain7d = toDouble(weather.get("totalRainfall7dMm"), 0.0);

        List<Map<String, Object>> scored = new ArrayList<>();
        for (String crop : candidateCrops) {
            String key = crop.toLowerCase(Locale.ROOT);
            boolean isSeasonalMatch = seasonalForDistrict.stream().anyMatch(s -> matchesCropLoose(s, crop));
            boolean isSignatureMatch = dp.signatureCrops().stream().anyMatch(s -> matchesCropLoose(s, crop));

            List<MarketPrice> pList = findMatchingPrices(priceByCrop, crop);
            BigDecimal medianPriceQtl = BigDecimal.ZERO;
            String trendDirection = "Insufficient History";
            long marketCount = 0;

            if (!pList.isEmpty()) {
                List<BigDecimal> modals = pList.stream().map(MarketPrice::getAvgPrice).sorted().toList();
                medianPriceQtl = computeMedian(trimOutliersIqr(modals));
                trendDirection = computeTrendDirection(pList);
                marketCount = pList.stream().map(MarketPrice::getMarketName).distinct().count();
            }

            long activeSuppliers = supplyCounts.entrySet().stream()
                    .filter(e -> matchesCropLoose(e.getKey(), crop))
                    .mapToLong(Map.Entry::getValue)
                    .sum();

            long observedEnquiries = demands.stream()
                    .filter(d -> !d.isEstimatedBaseline() && matchesCropLoose(d.getCropName(), crop))
                    .mapToLong(CropDemand::getEnquiryCount)
                    .sum();

            int score = 35;
            if (isSeasonalMatch) score += 28;
            if (isSignatureMatch) score += 16;
            if (marketCount >= 3) score += 8;
            else if (marketCount >= 1) score += 4;
            if ("Upward".equals(trendDirection)) score += 6;
            if (activeSuppliers == 0 && (isSeasonalMatch || isSignatureMatch)) score += 5; // low local competition
            if (observedEnquiries > 0) score += Math.min(8, (int) observedEnquiries * 2);

            // Live Open-Meteo weather suitability adjustment
            String weatherNote = "Neutral weather";
            if (rain7d > 30 && (key.contains("onion") || key.contains("groundnut") || key.contains("cotton"))) {
                score -= 8;
                weatherNote = "Heavy rain caution";
            } else if (rain7d >= 5 && rain7d <= 25 && (key.contains("paddy") || key.contains("ragi") || key.contains("maize"))) {
                score += 4;
                weatherNote = "Good moisture window";
            } else if (avgMaxTemp > 35 && (key.contains("tomato") || key.contains("potato") || key.contains("carrot"))) {
                score -= 6;
                weatherNote = "Heat stress watch";
            } else if (avgMaxTemp >= 20 && avgMaxTemp <= 32) {
                score += 3;
                weatherNote = "Favorable growing temps";
            }

            score = Math.max(25, Math.min(98, score));

            String matchTag = (isSeasonalMatch && isSignatureMatch) ? "Top District + Season Match"
                    : isSeasonalMatch ? "Seasonal Fit"
                    : isSignatureMatch ? "District Specialty"
                    : "Active APMC Demand";

            BigDecimal medianPerKg = medianPriceQtl.compareTo(BigDecimal.ZERO) > 0
                    ? medianPriceQtl.divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO;

            String rationale = String.format(
                    "%s for %s (%s, %s). %s%s. %d active platform listing%s.",
                    matchTag,
                    dp.name(),
                    dp.agroZone(),
                    dp.soilType(),
                    medianPerKg.compareTo(BigDecimal.ZERO) > 0
                            ? "Live Karnataka median ₹" + medianPerKg + "/kg across " + marketCount + " APMC" + (marketCount == 1 ? "" : "s")
                            : "No live APMC quote today — verify local mandi rate",
                    ". Weather: " + weatherNote,
                    activeSuppliers,
                    activeSuppliers == 1 ? "" : "s"
            );

            Map<String, Object> rec = new LinkedHashMap<>();
            rec.put("cropName", crop);
            rec.put("suitabilityScore", score);
            rec.put("matchTag", matchTag);
            rec.put("indicativeTrend", trendDirection);
            rec.put("activeSuppliers", activeSuppliers);
            rec.put("observedEnquiries", observedEnquiries);
            rec.put("referenceAvgPrice", medianPriceQtl);
            rec.put("referencePricePerKg", medianPerKg);
            rec.put("marketCount", marketCount);
            rec.put("weatherFit", weatherNote);
            rec.put("seasonContext", targetSeason);
            rec.put("rationale", rationale);
            scored.add(rec);
        }

        scored.sort((a, b) -> Integer.compare(
                ((Number) b.get("suitabilityScore")).intValue(),
                ((Number) a.get("suitabilityScore")).intValue()
        ));

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("indicativeOnly", true);
        res.put("regionScope", defaultState);
        res.put("district", dp.name());
        res.put("agroZone", dp.agroZone());
        res.put("soilType", dp.soilType());
        res.put("signatureCrops", dp.signatureCrops());
        res.put("availableDistricts", KarnatakaAgroProfile.allDistrictNames());
        res.put("stateContext", targetState);
        res.put("seasonContext", targetSeason);
        res.put("disclaimer", "District-calibrated suggestions combining agro-climatic zone profiles, Open-Meteo 7-day weather, and Karnataka AGMARKNET prices. Verify soil health and water availability before sowing.");
        res.put("recommendations", scored.stream().limit(8).toList());
        return res;
    }

    public Map<String, Object> getInsightsOverview(String district) {
        KarnatakaAgroProfile.DistrictProfile dp = KarnatakaAgroProfile.resolve(
                (district != null && !district.isBlank()) ? district : defaultDistrict
        );
        List<CropListing> listings = filterListingsByScope(listingRepository.findByStatusOrderByCreatedAtDesc("AVAILABLE"));
        List<MarketPrice> validPrices = getFilteredValidMarketPrices();
        Map<String, Object> weather = weatherAdvisoryService.getAgroWeather(defaultState, dp.name());

        Map<String, List<MarketPrice>> priceByCrop = validPrices.stream()
                .collect(Collectors.groupingBy(m -> m.getCropName().toLowerCase(Locale.ROOT)));

        List<Map<String, Object>> farmVsMandi = new ArrayList<>();
        for (CropListing c : listings) {
            List<MarketPrice> matches = findMatchingPrices(priceByCrop, c.getCropName());
            if (matches.isEmpty()) continue;
            BigDecimal mandiMedianKg = computeMedian(
                    trimOutliersIqr(matches.stream().map(MarketPrice::getAvgPrice).sorted().toList())
            ).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
            BigDecimal farmKg = toPricePerKg(c.getPricePerUnit(), c.getUnit());
            if (mandiMedianKg.compareTo(BigDecimal.ZERO) <= 0) continue;

            BigDecimal diffPct = farmKg.subtract(mandiMedianKg)
                    .multiply(BigDecimal.valueOf(100))
                    .divide(mandiMedianKg, 1, RoundingMode.HALF_UP);

            String signal = diffPct.doubleValue() < -5 ? "Below Mandi (Buyer Value)"
                    : diffPct.doubleValue() > 10 ? "Above Mandi (Premium/Direct)"
                    : "Aligned with Mandi";

            Map<String, Object> row = new LinkedHashMap<>();
            row.put("cropName", c.getCropName());
            row.put("district", c.getFarmer().getDistrict());
            row.put("farmPricePerKg", farmKg);
            row.put("mandiMedianPerKg", mandiMedianKg);
            row.put("spreadPct", diffPct);
            row.put("signal", signal);
            row.put("mandiMarketsCount", matches.stream().map(MarketPrice::getMarketName).distinct().count());
            farmVsMandi.add(row);
        }

        boolean hasLiveMandi = validPrices.stream().anyMatch(m -> !m.isDemoData());
        long distinctMarkets = validPrices.stream().map(MarketPrice::getMarketName).distinct().count();
        long distinctCommodities = validPrices.stream().map(MarketPrice::getCropName).distinct().count();
        long distinctDates = validPrices.stream().map(MarketPrice::getPriceDate).distinct().count();

        Map<String, Object> dataQuality = new LinkedHashMap<>();
        dataQuality.put("hasLiveMandi", hasLiveMandi);
        dataQuality.put("validMandiRows", validPrices.size());
        dataQuality.put("distinctMarkets", distinctMarkets);
        dataQuality.put("distinctCommodities", distinctCommodities);
        dataQuality.put("distinctDates", distinctDates);
        dataQuality.put("weatherAvailable", Boolean.TRUE.equals(weather.get("available")));
        dataQuality.put("confidenceLabel", hasLiveMandi && distinctMarkets >= 10 ? "High (Multi-APMC Live)"
                : hasLiveMandi ? "Medium (Live Single-Day)" : "Baseline (Demo Data)");

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("regionScope", defaultState);
        res.put("district", dp.name());
        res.put("agroZone", dp.agroZone());
        res.put("soilType", dp.soilType());
        res.put("availableDistricts", KarnatakaAgroProfile.allDistrictNames());
        res.put("dataQuality", dataQuality);
        res.put("weather", weather);
        res.put("farmVsMandi", farmVsMandi);
        return res;
    }

    private List<MarketPrice> getFilteredValidMarketPrices() {
        List<MarketPrice> all = marketPriceRepository.findAllByOrderByPriceDateAsc();
        boolean hasLive = all.stream().anyMatch(m -> !m.isDemoData());
        return all.stream()
                .filter(m -> !hasLive || !m.isDemoData())
                .filter(m -> !strictScope || matchesState(m.getState()))
                .filter(m -> m.getAvgPrice() != null
                        && m.getAvgPrice().compareTo(MIN_VALID_MODAL_PRICE) >= 0
                        && m.getAvgPrice().compareTo(MAX_VALID_MODAL_PRICE) <= 0)
                .toList();
    }

    private List<CropListing> filterListingsByScope(List<CropListing> list) {
        if (!strictScope) return list;
        return list.stream()
                .filter(c -> matchesState(c.getFarmer().getState()))
                .toList();
    }

    private boolean matchesState(String candidate) {
        return candidate != null && candidate.trim().equalsIgnoreCase(defaultState);
    }

    private List<MarketPrice> findMatchingPrices(Map<String, List<MarketPrice>> priceByCrop, String cropName) {
        String key = cropName.toLowerCase(Locale.ROOT);
        if (priceByCrop.containsKey(key)) return priceByCrop.get(key);
        List<MarketPrice> matched = new ArrayList<>();
        for (Map.Entry<String, List<MarketPrice>> e : priceByCrop.entrySet()) {
            if (matchesCropLoose(e.getKey(), cropName)) {
                matched.addAll(e.getValue());
            }
        }
        return matched;
    }

    private boolean matchesCropLoose(String a, String b) {
        if (a == null || b == null) return false;
        String x = a.toLowerCase(Locale.ROOT).replaceAll("[^a-z ]", " ").trim();
        String y = b.toLowerCase(Locale.ROOT).replaceAll("[^a-z ]", " ").trim();
        if (x.equals(y)) return true;
        if (x.contains("red onion") && y.equals("onion")) return true;
        if (y.contains("red onion") && x.equals("onion")) return true;
        if ((x.contains("paddy") || x.contains("rice")) && (y.contains("paddy") || y.contains("rice"))) return true;
        if (x.contains("ragi") && y.contains("ragi")) return true;
        if (x.contains("chilli") && y.contains("chilli")) return true;
        if (x.contains("beans") && y.contains("beans")) return true;
        if (x.contains("mango") && y.contains("mango")) return true;
        if (x.contains("banana") && y.contains("banana")) return true;
        if (x.contains("coconut") && y.contains("coconut")) return true;
        return x.length() >= 4 && y.length() >= 4 && (x.contains(y) || y.contains(x));
    }

    private List<BigDecimal> trimOutliersIqr(List<BigDecimal> sorted) {
        if (sorted.size() < 4) return sorted;
        BigDecimal q1 = sorted.get(sorted.size() / 4);
        BigDecimal q3 = sorted.get((sorted.size() * 3) / 4);
        BigDecimal iqr = q3.subtract(q1);
        if (iqr.compareTo(BigDecimal.ZERO) <= 0) return sorted;
        BigDecimal low = q1.subtract(iqr.multiply(BigDecimal.valueOf(1.5)));
        BigDecimal high = q3.add(iqr.multiply(BigDecimal.valueOf(1.5)));
        List<BigDecimal> filtered = sorted.stream()
                .filter(v -> v.compareTo(low) >= 0 && v.compareTo(high) <= 0)
                .toList();
        return filtered.isEmpty() ? sorted : filtered;
    }

    private BigDecimal computeMedian(List<BigDecimal> sorted) {
        if (sorted.isEmpty()) return BigDecimal.ZERO;
        int n = sorted.size();
        if (n % 2 == 1) return sorted.get(n / 2).setScale(2, RoundingMode.HALF_UP);
        return sorted.get(n / 2 - 1).add(sorted.get(n / 2))
                .divide(BigDecimal.valueOf(2), 2, RoundingMode.HALF_UP);
    }

    private String computeTrendDirection(List<MarketPrice> rows) {
        long distinctDates = rows.stream().map(MarketPrice::getPriceDate).distinct().count();
        if (distinctDates < 2) return "Insufficient History";
        List<MarketPrice> sorted = rows.stream()
                .sorted(Comparator.comparing(MarketPrice::getPriceDate))
                .toList();
        BigDecimal first = sorted.get(0).getAvgPrice();
        BigDecimal last = sorted.get(sorted.size() - 1).getAvgPrice();
        if (first.compareTo(BigDecimal.ZERO) <= 0) return "Stable";
        double pct = last.subtract(first).doubleValue() * 100.0 / first.doubleValue();
        if (pct >= 3.0) return "Upward";
        if (pct <= -3.0) return "Softening";
        return "Stable";
    }

    private BigDecimal toKg(BigDecimal qty, String unit) {
        if (qty == null) return BigDecimal.ZERO;
        String u = unit == null ? "kg" : unit.trim().toLowerCase(Locale.ROOT);
        if (u.contains("quintal") || u.equals("qtl")) return qty.multiply(BigDecimal.valueOf(100));
        if (u.contains("ton")) return qty.multiply(BigDecimal.valueOf(1000));
        return qty;
    }

    private BigDecimal toPricePerKg(BigDecimal price, String unit) {
        if (price == null) return BigDecimal.ZERO;
        String u = unit == null ? "kg" : unit.trim().toLowerCase(Locale.ROOT);
        if (u.contains("quintal") || u.equals("qtl")) return price.divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
        if (u.contains("ton")) return price.divide(BigDecimal.valueOf(1000), 2, RoundingMode.HALF_UP);
        return price.setScale(2, RoundingMode.HALF_UP);
    }

    private BigDecimal computeAvgFarmPricePerKg(List<CropListing> list) {
        if (list.isEmpty()) return BigDecimal.ZERO;
        BigDecimal sum = list.stream()
                .map(c -> toPricePerKg(c.getPricePerUnit(), c.getUnit()))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        return sum.divide(BigDecimal.valueOf(list.size()), 2, RoundingMode.HALF_UP);
    }

    private double toDouble(Object v, double fallback) {
        if (v instanceof Number n) return n.doubleValue();
        return fallback;
    }

    private String detectCurrentSeason() {
        int month = LocalDate.now().getMonthValue();
        if (month >= 6 && month <= 10) return "Kharif";
        if (month >= 11 || month <= 3) return "Rabi";
        return "Zaid (Summer)";
    }

    /**
     * Returns the current maximum allowed price for a crop converted to the requested unit,
     * or null if no market reference price exists for that crop.
     */
    public BigDecimal getMaxAllowedPriceForCrop(String cropName, String unit) {
        if (cropName == null || cropName.isBlank()) return null;
        String needle = cropName.trim().toLowerCase(Locale.ROOT);
        List<MarketPrice> valid = getFilteredValidMarketPrices();

        List<MarketPrice> matched = valid.stream()
                .filter(m -> m.getCropName() != null && m.getCropName().trim().toLowerCase(Locale.ROOT).equals(needle))
                .toList();
        if (matched.isEmpty()) {
            matched = valid.stream()
                    .filter(m -> m.getCropName() != null)
                    .filter(m -> {
                        String mc = m.getCropName().trim().toLowerCase(Locale.ROOT);
                        return mc.contains(needle) || needle.contains(mc);
                    })
                    .toList();
        }
        if (matched.isEmpty()) return null;

        BigDecimal maxQuintal = matched.stream()
                .map(MarketPrice::getMaxPrice)
                .filter(Objects::nonNull)
                .max(BigDecimal::compareTo)
                .orElse(null);
        if (maxQuintal == null || maxQuintal.compareTo(BigDecimal.ZERO) <= 0) return null;

        String u = unit == null ? "kg" : unit.trim().toLowerCase(Locale.ROOT);
        if (u.contains("quintal") || u.equals("qtl")) return maxQuintal.setScale(2, RoundingMode.HALF_UP);
        if (u.contains("ton")) return maxQuintal.multiply(BigDecimal.TEN).setScale(2, RoundingMode.HALF_UP);
        return maxQuintal.divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP);
    }
}
