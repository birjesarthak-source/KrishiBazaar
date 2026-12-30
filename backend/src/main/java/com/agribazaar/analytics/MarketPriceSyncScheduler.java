package com.agribazaar.analytics;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/**
 * Guaranteed daily synchronization schedule (Asia/Kolkata):
 * - 06:00 IST: Independent fetch for AGMARKNET and DoCA status check.
 * - 19:00 IST: Retry sources that failed or returned no new data in the morning run.
 * Uses database distributed locking via MarketSyncLockService to avoid duplicate runs.
 */
@Component
@ConditionalOnProperty(name = "app.mandi.scheduled-sync-enabled", havingValue = "true")
public class MarketPriceSyncScheduler {
    private static final Logger log = LoggerFactory.getLogger(MarketPriceSyncScheduler.class);
    private static final String LOCK_NAME = "AGMARKNET_DAILY";

    private final MarketPriceIntelligenceService intelligenceService;
    private final DocaRetailPriceService docaRetailPriceService;
    private final PriceSyncLogRepository syncLogRepository;
    private final MarketSyncLockService lockService;
    private final String defaultState;

    public MarketPriceSyncScheduler(
            MarketPriceIntelligenceService intelligenceService,
            DocaRetailPriceService docaRetailPriceService,
            PriceSyncLogRepository syncLogRepository,
            MarketSyncLockService lockService,
            @Value("${app.region.default-state:Karnataka}") String defaultState
    ) {
        this.intelligenceService = intelligenceService;
        this.docaRetailPriceService = docaRetailPriceService;
        this.syncLogRepository = syncLogRepository;
        this.lockService = lockService;
        this.defaultState = defaultState;
    }

    @Scheduled(cron = "${app.mandi.sync-morning-cron:0 0 6 * * *}", zone = "Asia/Kolkata")
    public void morningSync() {
        runSync("SCHEDULED_MORNING");
    }

    @Scheduled(cron = "${app.mandi.sync-evening-cron:0 0 19 * * *}", zone = "Asia/Kolkata")
    public void eveningRetrySync() {
        boolean alreadySucceededToday = syncLogRepository.findTopBySourceNameOrderByStartedAtDesc("AGMARKNET")
                .map(l -> "SUCCESS_NEW_DATA".equals(l.getStatus())
                        && l.getSourceReportDate() != null
                        && l.getSourceReportDate().equals(LocalDate.now()))
                .orElse(false);
        if (alreadySucceededToday) {
            log.info("Skipping 19:00 IST AGMARKNET retry: new data already synced today.");
            return;
        }
        runSync("SCHEDULED_EVENING");
    }

    private void runSync(String triggerType) {
        if (!lockService.tryAcquire(LOCK_NAME, Duration.ofMinutes(20))) {
            log.info("Skipping {} market sync: lock held by another instance.", triggerType);
            return;
        }
        PriceSyncLog agLog = new PriceSyncLog();
        agLog.setSourceName("AGMARKNET");
        agLog.setTriggerType(triggerType);
        agLog.setStartedAt(Instant.now());
        try {
            List<Map<String, Object>> results = intelligenceService.syncAllProviders(null, defaultState);
            int estimates = intelligenceService.persistEstimates(null, defaultState);
            agLog.setStatus(estimates > 0 ? "SUCCESS_NEW_DATA" : "SUCCESS_NO_NEW_DATA");
            agLog.setRecordsSaved(estimates);
            agLog.setSourceReportDate(LocalDate.now());
            log.info("{} AGMARKNET sync completed: {} provider results, {} estimates persisted.",
                    triggerType, results.size(), estimates);
        } catch (Exception ex) {
            agLog.setStatus("FAILED");
            agLog.setErrorMessage(ex.getMessage());
            log.warn("{} AGMARKNET sync failed: {}", triggerType, ex.getMessage());
        } finally {
            agLog.setFinishedAt(Instant.now());
            syncLogRepository.save(agLog);
            lockService.release(LOCK_NAME);
        }

        docaRetailPriceService.recordUnavailableScheduledCheck(triggerType);
    }
}
