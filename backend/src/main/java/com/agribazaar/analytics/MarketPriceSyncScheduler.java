package com.agribazaar.analytics;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.util.List;
import java.util.Map;

@Component
@ConditionalOnProperty(name = "app.mandi.scheduled-sync-enabled", havingValue = "true")
public class MarketPriceSyncScheduler {
    private static final Logger log = LoggerFactory.getLogger(MarketPriceSyncScheduler.class);
    private static final String LOCK_NAME = "AGMARKNET_DAILY";

    private final MarketPriceIntelligenceService intelligenceService;
    private final MarketSyncLockService lockService;
    private final String defaultState;

    public MarketPriceSyncScheduler(
            MarketPriceIntelligenceService intelligenceService,
            MarketSyncLockService lockService,
            @Value("${app.region.default-state:Karnataka}") String defaultState
    ) {
        this.intelligenceService = intelligenceService;
        this.lockService = lockService;
        this.defaultState = defaultState;
    }

    @Scheduled(cron = "${app.mandi.sync-cron:0 15 6 * * *}")
    public void scheduledSync() {
        if (!lockService.tryAcquire(LOCK_NAME, Duration.ofMinutes(20))) {
            log.info("Skipping scheduled market sync because another backend instance holds the database lock.");
            return;
        }
        try {
            List<Map<String, Object>> results = intelligenceService.syncAllProviders(null, defaultState);
            int estimates = intelligenceService.persistEstimates(null, defaultState);
            log.info("Scheduled market provider sync completed: {} provider results, {} estimates persisted.",
                    results.size(), estimates);
        } catch (Exception ex) {
            log.warn("Scheduled market provider sync failed: {}", ex.getMessage());
        } finally {
            lockService.release(LOCK_NAME);
        }
    }
}
