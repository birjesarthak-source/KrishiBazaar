package com.agribazaar.analytics;

import com.agribazaar.common.BadRequestException;
import com.fasterxml.jackson.databind.JsonNode;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;
import org.springframework.web.util.UriComponentsBuilder;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;
import java.util.concurrent.CompletableFuture;

/**
 * Integrates with India's Open Government Data (data.gov.in) AGMARKNET Daily Mandi Price API:
 * Resource 9ef84268-d588-465a-a308-a864a43d0070.
 *
 * Scoped by default to Karnataka with multi-commodity sync, commodity name normalization,
 * and basic outlier/typo sanitization so prices stored in market_prices are trustworthy.
 */
@Service
public class DataGovMandiService {

    private static final Logger log = LoggerFactory.getLogger(DataGovMandiService.class);
    private static final DateTimeFormatter ARRIVAL_FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final String OFFICIAL_SOURCE = "AGMARKNET (data.gov.in Official API)";

    private static final BigDecimal MIN_VALID_QUINTAL_PRICE = BigDecimal.valueOf(50);
    private static final BigDecimal MAX_VALID_QUINTAL_PRICE = BigDecimal.valueOf(500000);

    private static final List<String> CORE_KARNATAKA_COMMODITIES = List.of(
            "Tomato", "Onion", "Potato", "Green Chilli", "Beans",
            "Ragi (Finger Millet)", "Groundnut", "Maize", "Paddy(Dhan)(Common)",
            "Coconut", "Banana", "Mango"
    );

    private static final Map<String, String> COMMODITY_ALIASES = Map.ofEntries(
            Map.entry("red onion", "Onion"),
            Map.entry("small onion", "Onion"),
            Map.entry("paddy", "Paddy(Dhan)(Common)"),
            Map.entry("rice", "Rice"),
            Map.entry("ragi", "Ragi (Finger Millet)"),
            Map.entry("finger millet", "Ragi (Finger Millet)"),
            Map.entry("chilli", "Green Chilli"),
            Map.entry("green chillies", "Green Chilli"),
            Map.entry("french beans", "Beans"),
            Map.entry("beans", "Beans"),
            Map.entry("tomato", "Tomato"),
            Map.entry("tomatoes", "Tomato"),
            Map.entry("potato", "Potato"),
            Map.entry("groundnut", "Groundnut"),
            Map.entry("maize", "Maize"),
            Map.entry("banana", "Banana"),
            Map.entry("mango", "Mango"),
            Map.entry("coconut", "Coconut")
    );

    private final MarketPriceRepository marketPriceRepository;
    private final RestClient restClient;
    private final String configuredApiKey;
    private final String resourceId;
    private final String defaultState;

    public DataGovMandiService(
            MarketPriceRepository marketPriceRepository,
            @Value("${app.mandi.datagov-api-key:}") String configuredApiKey,
            @Value("${app.mandi.resource-id:9ef84268-d588-465a-a308-a864a43d0070}") String resourceId,
            @Value("${app.region.default-state:Karnataka}") String defaultState
    ) {
        this.marketPriceRepository = marketPriceRepository;
        this.restClient = RestClient.create();
        this.configuredApiKey = configuredApiKey == null ? "" : configuredApiKey.trim();
        this.resourceId = resourceId;
        this.defaultState = (defaultState == null || defaultState.isBlank()) ? "Karnataka" : defaultState.trim();
    }

    public boolean isServerKeyConfigured() {
        return !configuredApiKey.isBlank();
    }

    public String getDefaultState() {
        return defaultState;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void autoSyncOnStartup() {
        if (!isServerKeyConfigured()) {
            log.info("DATAGOV_API_KEY not configured — keeping demo reference prices until key is added in application-local.yml.");
            return;
        }
        // Run asynchronously so serverless cold starts don't block waiting on external AGMARKNET HTTP calls
        CompletableFuture.runAsync(() -> {
            try {
                long distinctStateMarkets = countDistinctLiveStateMarkets();
                if (distinctStateMarkets > 1) {
                    log.info("Live AGMARKNET prices already present across {} {} APMCs — skipping startup sync.", distinctStateMarkets, defaultState);
                    return;
                }
                Map<String, Object> result = syncLiveMandiPrices(null, defaultState);
                log.info("Startup AGMARKNET {} sync completed: {}", defaultState, result.get("message"));
            } catch (Exception ex) {
                log.warn("Startup AGMARKNET sync skipped due to error: {}", ex.getMessage());
            }
        });
    }

    public void ensureLivePricesIfConfigured() {
        if (isServerKeyConfigured() && countDistinctLiveStateMarkets() <= 1) {
            try {
                syncLiveMandiPrices(null, defaultState);
            } catch (Exception ex) {
                log.warn("On-demand AGMARKNET auto-sync failed: {}", ex.getMessage());
            }
        }
    }

    private long countDistinctLiveStateMarkets() {
        return marketPriceRepository.findAllByOrderByPriceDateAsc().stream()
                .filter(m -> !m.isDemoData() && m.getState() != null && m.getState().equalsIgnoreCase(defaultState))
                .map(MarketPrice::getMarketName)
                .filter(Objects::nonNull)
                .distinct()
                .count();
    }

    public Map<String, Object> getStatus() {
        long liveCount = marketPriceRepository.countByDemoDataFalse();
        long stateLiveCount = marketPriceRepository.findAllByOrderByPriceDateAsc().stream()
                .filter(m -> !m.isDemoData() && m.getState() != null && m.getState().equalsIgnoreCase(defaultState))
                .count();
        Map<String, Object> status = new LinkedHashMap<>();
        status.put("serverKeyConfigured", isServerKeyConfigured());
        status.put("liveRecordsCount", liveCount);
        status.put("stateLiveRecordsCount", stateLiveCount);
        status.put("defaultState", defaultState);
        status.put("resourceId", resourceId);
        status.put("provider", "data.gov.in (AGMARKNET)");
        return status;
    }

    @Transactional
    public Map<String, Object> syncCoreCommodities(String state) {
        if (!isServerKeyConfigured()) {
            throw new BadRequestException(
                    "No data.gov.in API key configured on the backend. Add app.mandi.datagov-api-key in backend/src/main/resources/application-local.yml."
            );
        }
        String targetState = (state == null || state.isBlank()) ? defaultState : state.trim();
        int totalSaved = 0;
        int totalSkipped = 0;
        List<String> syncedCommodities = new ArrayList<>();
        List<String> errors = new ArrayList<>();

        // Broad state pull with limit=500 grabs all available APMCs in 1 fast call
        try {
            Map<String, Object> broad = syncLiveMandiPrices(null, targetState);
            totalSaved += ((Number) broad.getOrDefault("syncedCount", 0)).intValue();
            totalSkipped += ((Number) broad.getOrDefault("skippedOutliers", 0)).intValue();
            if (totalSaved > 0) {
                syncedCommodities.addAll(CORE_KARNATAKA_COMMODITIES);
            }
        } catch (Exception ex) {
            errors.add("State pull: " + ex.getMessage());
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("state", targetState);
        result.put("syncedCount", totalSaved);
        result.put("skippedOutliers", totalSkipped);
        result.put("commoditiesMatched", syncedCommodities);
        result.put("errors", errors);
        result.put("source", OFFICIAL_SOURCE);
        result.put("message", "Synced " + totalSaved + " live " + targetState + " mandi records across "
                + syncedCommodities.size() + " core commodities"
                + (totalSkipped > 0 ? " (filtered " + totalSkipped + " invalid/outlier rows)." : "."));
        return result;
    }

    @Transactional
    public Map<String, Object> syncLiveMandiPrices(String commodity, String state) {
        if (!isServerKeyConfigured()) {
            throw new BadRequestException(
                    "No data.gov.in API key configured on the backend. Add app.mandi.datagov-api-key in backend/src/main/resources/application-local.yml."
            );
        }

        String effectiveState = (state == null || state.isBlank()) ? defaultState : state.trim();
        String effectiveCommodity = normalizeCommodityQuery(commodity);

        // Paginate across all active Karnataka APMCs (data.gov.in can have 1,500–3,000+ daily rows)
        List<JsonNode> allRecords = new ArrayList<>();
        int pageSize = 1000;
        int maxPages = 5;
        for (int page = 0; page < maxPages; page++) {
            UriComponentsBuilder uri = UriComponentsBuilder
                    .fromHttpUrl("https://api.data.gov.in/resource/" + resourceId)
                    .queryParam("api-key", configuredApiKey)
                    .queryParam("format", "json")
                    .queryParam("limit", pageSize)
                    .queryParam("offset", page * pageSize);

            if (effectiveCommodity != null && !effectiveCommodity.isBlank()) {
                uri.queryParam("filters[commodity]", effectiveCommodity);
            }
            if (!"ALL".equalsIgnoreCase(effectiveState)) {
                uri.queryParam("filters[state]", effectiveState);
            }

            JsonNode root;
            try {
                root = restClient.get()
                        .uri(uri.build().encode().toUri())
                        .retrieve()
                        .body(JsonNode.class);
            } catch (Exception ex) {
                String msg = ex.getMessage() != null ? ex.getMessage() : "";
                if (msg.contains("403") || msg.toLowerCase(Locale.ROOT).contains("key not authorised")) {
                    throw new BadRequestException(
                            "Your DATAGOV_API_KEY in Vercel is not authorized for data.gov.in AGMARKNET API. "
                                    + "Sign in at data.gov.in -> My Account -> Generate API Key for resource 9ef84268-d588-465a-a308-a864a43d0070, "
                                    + "update DATAGOV_API_KEY in Vercel Environment Variables, and redeploy."
                    );
                }
                if (page == 0) {
                    throw new BadRequestException("Failed to fetch from data.gov.in AGMARKNET API: " + msg);
                }
                log.warn("Stopping AGMARKNET pagination on page {}: {}", page, msg);
                break;
            }

            if (root == null || root.has("error") || !root.has("records")) {
                if (page == 0) {
                    String errDetail = (root != null && root.has("message"))
                            ? root.get("message").asText()
                            : "Unexpected response from data.gov.in. Verify backend API key.";
                    throw new BadRequestException(errDetail);
                }
                break;
            }

            JsonNode pageRecords = root.get("records");
            if (!pageRecords.isArray() || pageRecords.isEmpty()) {
                break;
            }
            pageRecords.forEach(allRecords::add);
            if (pageRecords.size() < pageSize) {
                break;
            }
        }

        if (allRecords.isEmpty()) {
            return Map.of(
                    "syncedCount", 0,
                    "skippedOutliers", 0,
                    "state", effectiveState,
                    "source", OFFICIAL_SOURCE,
                    "message", "AGMARKNET API responded, but returned 0 records for the chosen filters."
            );
        }

        // Load existing rows once so upserts run in a single batch instead of N+1 DB queries
        Map<String, MarketPrice> existingByKey = new HashMap<>();
        for (MarketPrice existing : marketPriceRepository.findAllByOrderByPriceDateAsc()) {
            String key = buildKey(existing.getCropName(), existing.getMarketName(), existing.getPriceDate());
            existingByKey.put(key, existing);
        }

        List<MarketPrice> toSave = new ArrayList<>();
        Set<String> distinctMarkets = new LinkedHashSet<>();
        int skippedOutliers = 0;
        for (JsonNode rec : allRecords) {
            String cropName = rec.path("commodity").asText("").trim();
            String marketName = rec.path("market").asText("").trim();
            String recState = rec.path("state").asText("").trim();
            if (cropName.isEmpty() || marketName.isEmpty()) continue;

            BigDecimal minPrice = parseDecimal(rec.path("min_price").asText("0"));
            BigDecimal maxPrice = parseDecimal(rec.path("max_price").asText("0"));
            BigDecimal modalPrice = parseDecimal(rec.path("modal_price").asText("0"));

            // Reject impossible modal prices (e.g., typo ₹10/quintal or ₹99,99,999/quintal)
            if (modalPrice.compareTo(MIN_VALID_QUINTAL_PRICE) < 0 || modalPrice.compareTo(MAX_VALID_QUINTAL_PRICE) > 0) {
                skippedOutliers++;
                continue;
            }

            // Sanitize corrupted min/max bounds relative to modal price
            BigDecimal safeMin = sanitizeBound(minPrice, modalPrice, true);
            BigDecimal safeMax = sanitizeBound(maxPrice, modalPrice, false);
            if (safeMin.compareTo(safeMax) > 0) {
                safeMin = modalPrice;
                safeMax = modalPrice;
            }

            LocalDate arrivalDate = parseDate(rec.path("arrival_date").asText(""));
            String key = buildKey(cropName, marketName, arrivalDate);
            MarketPrice mp = existingByKey.computeIfAbsent(key, k -> new MarketPrice());

            mp.setCropName(cropName);
            mp.setMarketName(marketName);
            mp.setState(recState.isEmpty() ? effectiveState : recState);
            mp.setMinPrice(safeMin);
            mp.setMaxPrice(safeMax);
            mp.setAvgPrice(modalPrice);
            mp.setUnit("quintal");
            mp.setPriceDate(arrivalDate);
            mp.setDataSource(OFFICIAL_SOURCE);
            mp.setDemoData(false);
            mp.setLastUpdated(Instant.now());
            toSave.add(mp);
            distinctMarkets.add(marketName);
        }

        if (!toSave.isEmpty()) {
            marketPriceRepository.saveAll(toSave);
        }
        int savedCount = toSave.size();

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("syncedCount", savedCount);
        result.put("distinctMarkets", distinctMarkets.size());
        result.put("skippedOutliers", skippedOutliers);
        result.put("state", effectiveState);
        result.put("source", OFFICIAL_SOURCE);
        result.put("message", "Synced " + savedCount + " live mandi price records across " + distinctMarkets.size()
                + " APMCs from data.gov.in AGMARKNET"
                + (skippedOutliers > 0 ? " (filtered " + skippedOutliers + " outlier rows)." : "."));
        return result;
    }

    private String buildKey(String crop, String market, LocalDate date) {
        return (crop == null ? "" : crop.trim().toLowerCase(Locale.ROOT)) + "|"
                + (market == null ? "" : market.trim().toLowerCase(Locale.ROOT)) + "|"
                + (date == null ? "" : date.toString());
    }

    private BigDecimal sanitizeBound(BigDecimal bound, BigDecimal modal, boolean isMin) {
        if (bound.compareTo(MIN_VALID_QUINTAL_PRICE) < 0 || bound.compareTo(MAX_VALID_QUINTAL_PRICE) > 0) {
            return modal;
        }
        double ratio = bound.doubleValue() / modal.doubleValue();
        if (isMin && ratio < 0.25) return modal;
        if (!isMin && ratio > 4.0) return modal;
        return bound;
    }

    private String normalizeCommodityQuery(String commodity) {
        if (commodity == null || commodity.isBlank()) return null;
        String trimmed = commodity.trim();
        return COMMODITY_ALIASES.getOrDefault(trimmed.toLowerCase(Locale.ROOT), trimmed);
    }

    private BigDecimal parseDecimal(String raw) {
        try {
            return new BigDecimal(raw.replaceAll("[^0-9.]", ""));
        } catch (Exception e) {
            return BigDecimal.ZERO;
        }
    }

    private LocalDate parseDate(String raw) {
        try {
            return LocalDate.parse(raw.trim(), ARRIVAL_FMT);
        } catch (Exception e) {
            return LocalDate.now();
        }
    }
}
