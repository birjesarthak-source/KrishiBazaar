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
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Integrates with India's Open Government Data (data.gov.in) AGMARKNET Daily Mandi Price API:
 * Resource 9ef84268-d588-465a-a308-a864a43d0070.
 * Uses the backend-configured API key so end users never have to paste an API key in the UI.
 */
@Service
public class DataGovMandiService {

    private static final Logger log = LoggerFactory.getLogger(DataGovMandiService.class);
    private static final DateTimeFormatter ARRIVAL_FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy");
    private static final String OFFICIAL_SOURCE = "AGMARKNET (data.gov.in Official API)";

    private final MarketPriceRepository marketPriceRepository;
    private final RestClient restClient;
    private final String configuredApiKey;
    private final String resourceId;

    public DataGovMandiService(
            MarketPriceRepository marketPriceRepository,
            @Value("${app.mandi.datagov-api-key:}") String configuredApiKey,
            @Value("${app.mandi.resource-id:9ef84268-d588-465a-a308-a864a43d0070}") String resourceId
    ) {
        this.marketPriceRepository = marketPriceRepository;
        this.restClient = RestClient.create();
        this.configuredApiKey = configuredApiKey == null ? "" : configuredApiKey.trim();
        this.resourceId = resourceId;
    }

    public boolean isServerKeyConfigured() {
        return !configuredApiKey.isBlank();
    }

    @EventListener(ApplicationReadyEvent.class)
    public void autoSyncOnStartup() {
        if (!isServerKeyConfigured()) {
            log.info("DATAGOV_API_KEY not configured — keeping demo reference prices until key is added in application-local.yml.");
            return;
        }
        try {
            Map<String, Object> result = syncLiveMandiPrices(null, null);
            log.info("Startup AGMARKNET sync completed: {}", result.get("message"));
        } catch (Exception ex) {
            log.warn("Startup AGMARKNET sync skipped due to error: {}", ex.getMessage());
        }
    }

    public void ensureLivePricesIfConfigured() {
        if (isServerKeyConfigured() && marketPriceRepository.countByDemoDataFalse() == 0) {
            try {
                syncLiveMandiPrices(null, null);
            } catch (Exception ex) {
                log.warn("On-demand AGMARKNET auto-sync failed: {}", ex.getMessage());
            }
        }
    }

    public Map<String, Object> getStatus() {
        long liveCount = marketPriceRepository.countByDemoDataFalse();
        return Map.of(
                "serverKeyConfigured", isServerKeyConfigured(),
                "liveRecordsCount", liveCount,
                "resourceId", resourceId,
                "provider", "data.gov.in (AGMARKNET)"
        );
    }

    @Transactional
    public Map<String, Object> syncLiveMandiPrices(String commodity, String state) {
        if (!isServerKeyConfigured()) {
            throw new BadRequestException(
                    "No data.gov.in API key configured on the backend. Add app.mandi.datagov-api-key in backend/src/main/resources/application-local.yml."
            );
        }

        UriComponentsBuilder uri = UriComponentsBuilder
                .fromHttpUrl("https://api.data.gov.in/resource/" + resourceId)
                .queryParam("api-key", configuredApiKey)
                .queryParam("format", "json")
                .queryParam("limit", 30);

        if (commodity != null && !commodity.isBlank()) {
            uri.queryParam("filters[commodity]", commodity.trim());
        }
        if (state != null && !state.isBlank()) {
            uri.queryParam("filters[state]", state.trim());
        }

        JsonNode root;
        try {
            root = restClient.get()
                    .uri(uri.build().encode().toUri())
                    .retrieve()
                    .body(JsonNode.class);
        } catch (Exception ex) {
            throw new BadRequestException("Failed to fetch from data.gov.in AGMARKNET API: " + ex.getMessage());
        }

        if (root == null || root.has("error") || !root.has("records")) {
            String errDetail = (root != null && root.has("message"))
                    ? root.get("message").asText()
                    : "Unexpected response from data.gov.in. Verify backend API key.";
            throw new BadRequestException(errDetail);
        }

        JsonNode records = root.get("records");
        if (!records.isArray() || records.isEmpty()) {
            return Map.of(
                    "syncedCount", 0,
                    "source", OFFICIAL_SOURCE,
                    "message", "AGMARKNET API responded, but returned 0 records for the chosen filters."
            );
        }

        int savedCount = 0;
        for (JsonNode rec : records) {
            String cropName = rec.path("commodity").asText("").trim();
            String marketName = rec.path("market").asText("").trim();
            String recState = rec.path("state").asText("").trim();
            if (cropName.isEmpty() || marketName.isEmpty()) continue;

            BigDecimal minPrice = parseDecimal(rec.path("min_price").asText("0"));
            BigDecimal maxPrice = parseDecimal(rec.path("max_price").asText("0"));
            BigDecimal modalPrice = parseDecimal(rec.path("modal_price").asText("0"));
            if (modalPrice.compareTo(BigDecimal.ZERO) <= 0) continue;

            LocalDate arrivalDate = parseDate(rec.path("arrival_date").asText(""));

            MarketPrice mp = marketPriceRepository
                    .findFirstByCropNameIgnoreCaseAndMarketNameIgnoreCaseAndPriceDate(cropName, marketName, arrivalDate)
                    .orElseGet(MarketPrice::new);

            mp.setCropName(cropName);
            mp.setMarketName(marketName);
            mp.setState(recState.isEmpty() ? "India" : recState);
            mp.setMinPrice(minPrice.compareTo(BigDecimal.ZERO) > 0 ? minPrice : modalPrice);
            mp.setMaxPrice(maxPrice.compareTo(BigDecimal.ZERO) > 0 ? maxPrice : modalPrice);
            mp.setAvgPrice(modalPrice);
            mp.setUnit("quintal");
            mp.setPriceDate(arrivalDate);
            mp.setDataSource(OFFICIAL_SOURCE);
            mp.setDemoData(false);
            mp.setLastUpdated(Instant.now());
            marketPriceRepository.save(mp);
            savedCount++;
        }

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("syncedCount", savedCount);
        result.put("source", OFFICIAL_SOURCE);
        result.put("message", "Synced " + savedCount + " live mandi price records from data.gov.in AGMARKNET.");
        return result;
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
