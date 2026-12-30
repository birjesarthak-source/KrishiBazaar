package com.agribazaar.analytics;

import com.agribazaar.common.ApiResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.Instant;
import java.time.LocalDate;
import java.util.Map;

/**
 * ADMIN-only endpoints for triggering price synchronization, importing official DoCA retail CSVs,
 * and reviewing synchronization attempt logs. Protected by SecurityConfig `/api/admin/**` hasRole("ADMIN").
 */
@RestController
@RequestMapping("/api/admin/prices")
public class AdminPriceController {

    private final DataGovMandiService dataGovMandiService;
    private final DocaRetailPriceService docaRetailPriceService;
    private final PriceSyncLogRepository syncLogRepository;

    public AdminPriceController(
            DataGovMandiService dataGovMandiService,
            DocaRetailPriceService docaRetailPriceService,
            PriceSyncLogRepository syncLogRepository
    ) {
        this.dataGovMandiService = dataGovMandiService;
        this.docaRetailPriceService = docaRetailPriceService;
        this.syncLogRepository = syncLogRepository;
    }

    @PostMapping("/sync")
    public ResponseEntity<ApiResponse<Map<String, Object>>> triggerSync(
            @RequestParam(required = false) String commodity,
            @RequestParam(required = false, defaultValue = "Karnataka") String state
    ) {
        PriceSyncLog log = new PriceSyncLog();
        log.setSourceName("AGMARKNET");
        log.setTriggerType("MANUAL_ADMIN");
        log.setStartedAt(Instant.now());
        try {
            Map<String, Object> result = dataGovMandiService.syncLiveMandiPrices(commodity, state);
            int saved = ((Number) result.getOrDefault("syncedCount", 0)).intValue();
            int skipped = ((Number) result.getOrDefault("skippedOutliers", 0)).intValue();
            log.setStatus(saved > 0 ? "SUCCESS_NEW_DATA" : "SUCCESS_NO_NEW_DATA");
            log.setRecordsSaved(saved);
            log.setRecordsSkipped(skipped);
            if (saved > 0) log.setSourceReportDate(LocalDate.now());
            log.setFinishedAt(Instant.now());
            syncLogRepository.save(log);
            return ResponseEntity.ok(ApiResponse.ok(String.valueOf(result.get("message")), result));
        } catch (Exception ex) {
            log.setStatus("FAILED");
            log.setErrorMessage(ex.getMessage());
            log.setFinishedAt(Instant.now());
            syncLogRepository.save(log);
            throw ex;
        }
    }

    @PostMapping("/sync-all-india")
    public ResponseEntity<ApiResponse<Map<String, Object>>> triggerAllIndiaSync(
            @RequestParam(required = false) String commodity
    ) {
        return triggerSync(commodity, "ALL");
    }

    @PostMapping("/backfill-history")
    public ResponseEntity<ApiResponse<Map<String, Object>>> backfillHistory(
            @RequestParam(required = false, defaultValue = "Karnataka") String state,
            @RequestParam(required = false, defaultValue = "14") int days
    ) {
        Map<String, Object> result = dataGovMandiService.backfillHistoricalPrices(state, days);
        return ResponseEntity.ok(ApiResponse.ok(String.valueOf(result.get("message")), result));
    }

    @PostMapping(value = "/import-retail-csv", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<Map<String, Object>>> importRetailCsv(
            @RequestPart("file") MultipartFile file,
            @RequestParam(required = false) String sourceUrl
    ) throws Exception {
        Map<String, Object> result = docaRetailPriceService.importCsv(file.getInputStream(), sourceUrl, "MANUAL_ADMIN");
        return ResponseEntity.ok(ApiResponse.ok("Retail CSV import completed.", result));
    }

    @GetMapping("/sync-logs")
    public ResponseEntity<ApiResponse<Page<PriceSyncLog>>> getSyncLogs(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        int safeSize = Math.min(Math.max(size, 1), 100);
        return ResponseEntity.ok(ApiResponse.ok(
                syncLogRepository.findAllByOrderByStartedAtDesc(PageRequest.of(Math.max(page, 0), safeSize))
        ));
    }
}
