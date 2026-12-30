package com.agribazaar.analytics;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDate;
import java.util.*;

/**
 * Handles Department of Consumer Affairs (DoCA) daily retail & wholesale price reports.
 *
 * IMPORTANT: As verified, fcainfoweb.nic.in does NOT provide an unauthenticated public REST API
 * or bulk CSV download endpoint (interactive web portal / CAPTCHA). We strictly DO NOT scrape
 * or bypass access controls; instead, this service provides a validated, idempotent CSV import
 * pipeline for official DoCA / Dataful / HDX retail price CSV files.
 */
@Service
public class DocaRetailPriceService {

    public static final String SOURCE_NAME = "DOCA_PMS_IMPORT";
    public static final String OFFICIAL_PORTAL = "https://fcainfoweb.nic.in/reports/report_menu_web.aspx";

    private final RetailPriceRecordRepository retailRepository;
    private final PriceSyncLogRepository syncLogRepository;

    public DocaRetailPriceService(
            RetailPriceRecordRepository retailRepository,
            PriceSyncLogRepository syncLogRepository
    ) {
        this.retailRepository = retailRepository;
        this.syncLogRepository = syncLogRepository;
    }

    /**
     * Imports a CSV with header: commodity,state,centre,district,retail_price,wholesale_price,unit,report_date,geographic_scope
     * Rejects zero/negative prices, skips malformed rows, and prevents duplicates idempotently.
     */
    @Transactional
    public Map<String, Object> importCsv(InputStream inputStream, String sourceUrl, String triggerType) {
        PriceSyncLog log = new PriceSyncLog();
        log.setSourceName(SOURCE_NAME);
        log.setTriggerType(triggerType != null ? triggerType : "MANUAL_ADMIN");
        log.setStartedAt(Instant.now());

        int fetched = 0;
        int saved = 0;
        int skipped = 0;
        LocalDate latestReportDate = null;

        try (BufferedReader reader = new BufferedReader(new InputStreamReader(inputStream, StandardCharsets.UTF_8))) {
            String headerLine = reader.readLine();
            if (headerLine == null || headerLine.isBlank()) {
                return finishLog(log, "FAILED", 0, 0, 0, null, "CSV file is empty.");
            }
            Map<String, Integer> colIdx = parseHeader(headerLine);
            if (!colIdx.containsKey("commodity") || !colIdx.containsKey("retail_price") || !colIdx.containsKey("report_date")) {
                return finishLog(log, "FAILED", 0, 0, 0, null,
                        "CSV must contain at least: commodity, retail_price, report_date.");
            }

            String line;
            while ((line = reader.readLine()) != null) {
                if (line.isBlank()) continue;
                fetched++;
                String[] parts = line.split(",(?=(?:[^\"]*\"[^\"]*\")*[^\"]*$)", -1);
                try {
                    String commodity = getCol(parts, colIdx, "commodity");
                    String state = defaultIfBlank(getCol(parts, colIdx, "state"), "All India");
                    String centre = defaultIfBlank(getCol(parts, colIdx, "centre"), state);
                    String district = getCol(parts, colIdx, "district");
                    String retailStr = getCol(parts, colIdx, "retail_price");
                    String wholesaleStr = getCol(parts, colIdx, "wholesale_price");
                    String unit = defaultIfBlank(getCol(parts, colIdx, "unit"), "kg").toLowerCase(Locale.ROOT);
                    String dateStr = getCol(parts, colIdx, "report_date");
                    String scope = defaultIfBlank(getCol(parts, colIdx, "geographic_scope"), inferScope(state, centre, district));

                    if (commodity == null || commodity.isBlank() || retailStr == null || dateStr == null) {
                        skipped++;
                        continue;
                    }

                    BigDecimal retailPrice = new BigDecimal(retailStr.trim());
                    if (retailPrice.compareTo(BigDecimal.ZERO) <= 0) {
                        skipped++;
                        continue;
                    }

                    BigDecimal wholesalePrice = null;
                    if (wholesaleStr != null && !wholesaleStr.isBlank()) {
                        BigDecimal wp = new BigDecimal(wholesaleStr.trim());
                        if (wp.compareTo(BigDecimal.ZERO) > 0) wholesalePrice = wp;
                    }

                    LocalDate reportDate = LocalDate.parse(dateStr.trim());
                    if (latestReportDate == null || reportDate.isAfter(latestReportDate)) {
                        latestReportDate = reportDate;
                    }

                    if (retailRepository.findByCommodityIgnoreCaseAndStateIgnoreCaseAndCentreIgnoreCaseAndReportDateAndSourceName(
                            commodity.trim(), state.trim(), centre.trim(), reportDate, SOURCE_NAME).isPresent()) {
                        skipped++;
                        continue;
                    }

                    RetailPriceRecord rec = new RetailPriceRecord();
                    rec.setCommodity(commodity.trim());
                    rec.setState(state.trim());
                    rec.setCentre(centre.trim());
                    rec.setDistrict(district != null && !district.isBlank() ? district.trim() : null);
                    rec.setRetailPrice(retailPrice);
                    rec.setWholesalePrice(wholesalePrice);
                    rec.setUnit(unit);
                    rec.setReportDate(reportDate);
                    rec.setGeographicScope(scope.toUpperCase(Locale.ROOT));
                    rec.setSourceName(SOURCE_NAME);
                    rec.setSourceUrl(sourceUrl != null && !sourceUrl.isBlank() ? sourceUrl.trim() : OFFICIAL_PORTAL);
                    rec.setDataType("ACTUAL_GOVERNMENT");
                    rec.setValidationStatus("VALID");
                    rec.setRetrievedAt(Instant.now());
                    retailRepository.save(rec);
                    saved++;
                } catch (Exception rowEx) {
                    skipped++;
                }
            }

            String status = saved > 0 ? "SUCCESS_NEW_DATA" : "SUCCESS_NO_NEW_DATA";
            return finishLog(log, status, fetched, saved, skipped, latestReportDate, null);
        } catch (Exception ex) {
            return finishLog(log, "FAILED", fetched, saved, skipped, latestReportDate, ex.getMessage());
        }
    }

    public Map<String, Object> recordUnavailableScheduledCheck(String triggerType) {
        PriceSyncLog log = new PriceSyncLog();
        log.setSourceName(SOURCE_NAME);
        log.setTriggerType(triggerType);
        log.setStartedAt(Instant.now());
        return finishLog(log, "UNCONFIGURED", 0, 0, 0, null,
                "fcainfoweb.nic.in has no verified public API/CSV download endpoint. Use POST /api/admin/prices/import-retail-csv to import official DoCA reports without scraping.");
    }

    private Map<String, Object> finishLog(
            PriceSyncLog log, String status, int fetched, int saved, int skipped, LocalDate reportDate, String error
    ) {
        log.setStatus(status);
        log.setRecordsFetched(fetched);
        log.setRecordsSaved(saved);
        log.setRecordsSkipped(skipped);
        log.setSourceReportDate(reportDate);
        log.setErrorMessage(error);
        log.setFinishedAt(Instant.now());
        syncLogRepository.save(log);

        Map<String, Object> res = new LinkedHashMap<>();
        res.put("sourceName", log.getSourceName());
        res.put("status", status);
        res.put("recordsFetched", fetched);
        res.put("recordsSaved", saved);
        res.put("recordsSkipped", skipped);
        res.put("sourceReportDate", reportDate);
        res.put("errorMessage", error);
        return res;
    }

    private Map<String, Integer> parseHeader(String headerLine) {
        String[] cols = headerLine.split(",", -1);
        Map<String, Integer> map = new HashMap<>();
        for (int i = 0; i < cols.length; i++) {
            map.put(cols[i].trim().toLowerCase(Locale.ROOT).replace("\"", ""), i);
        }
        return map;
    }

    private String getCol(String[] parts, Map<String, Integer> colIdx, String name) {
        Integer idx = colIdx.get(name);
        if (idx == null || idx >= parts.length) return null;
        return parts[idx].trim().replace("\"", "");
    }

    private String defaultIfBlank(String value, String fallback) {
        return (value == null || value.isBlank()) ? fallback : value.trim();
    }

    private String inferScope(String state, String centre, String district) {
        if ("All India".equalsIgnoreCase(state)) return "ALL_INDIA";
        if (district != null && !district.isBlank()) return "DISTRICT";
        if (centre != null && !centre.equalsIgnoreCase(state)) return "CENTRE";
        return "STATE";
    }
}
