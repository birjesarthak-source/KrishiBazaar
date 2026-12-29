package com.agribazaar.analytics;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;

/** Normalizes the existing market feed and produces transparent representative prices. */
@Service
public class MarketPriceIntelligenceService {
    private static final BigDecimal MIN_PRICE = BigDecimal.valueOf(50);
    private static final BigDecimal MAX_PRICE = BigDecimal.valueOf(500_000);
    private final MarketPriceRepository marketPriceRepository;
    private final PriceSourceRepository sourceRepository;
    private final PriceEstimateRepository estimateRepository;
    private final PriceHistoryRepository historyRepository;
    private final MarketDataProviderRegistry providerRegistry;

    public MarketPriceIntelligenceService(MarketPriceRepository marketPriceRepository,
                                          PriceSourceRepository sourceRepository,
                                          PriceEstimateRepository estimateRepository,
                                          PriceHistoryRepository historyRepository,
                                          MarketDataProviderRegistry providerRegistry) {
        this.marketPriceRepository = marketPriceRepository;
        this.sourceRepository = sourceRepository;
        this.estimateRepository = estimateRepository;
        this.historyRepository = historyRepository;
        this.providerRegistry = providerRegistry;
        ensureSourceCatalog();
    }

    @Transactional
    public void ensureSourceCatalog() {
        for (MarketDataProvider provider : providerRegistry.all()) {
            ensureSource(
                    provider.sourceName(),
                    provider.providerType(),
                    provider.isConfigured() ? "ACTIVE" : "UNAVAILABLE"
            );
        }
    }

    private PriceSource ensureSource(String name, String type, String status) {
        PriceSource source = sourceRepository.findBySourceNameIgnoreCase(name)
                .orElseGet(() -> sourceRepository.save(new PriceSource(name, type, status)));
        if (!"AGMARKNET".equals(name) || source.getLastSuccessfulSync() == null) source.setStatus(status);
        return sourceRepository.save(source);
    }

    public List<Map<String, Object>> getSources() {
        ensureSourceCatalog();
        return sourceRepository.findAll().stream().map(source -> {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("sourceName", source.getSourceName());
            row.put("providerType", source.getProviderType());
            row.put("status", source.getStatus());
            row.put("lastSuccessfulSync", source.getLastSuccessfulSync());
            row.put("access", "AGMARKNET".equalsIgnoreCase(source.getSourceName())
                    ? "Configured through DATAGOV_API_KEY"
                    : "No permitted official API/download method verified");
            return row;
        }).toList();
    }

    @Transactional
    public void markAgmarknetSync() {
        PriceSource source = ensureSource("AGMARKNET", "OFFICIAL_API", "ACTIVE");
        source.setStatus("ACTIVE");
        source.setLastSuccessfulSync(Instant.now());
        sourceRepository.save(source);
    }

    @Transactional
    public List<Map<String, Object>> syncAllProviders(String commodity, String state) {
        List<Map<String, Object>> results = providerRegistry.syncAll(commodity, state);
        for (Map<String, Object> result : results) {
            String sourceName = String.valueOf(result.get("source"));
            MarketDataProvider provider = providerRegistry.get(sourceName);
            if (provider == null) continue;
            PriceSource source = ensureSource(sourceName, provider.providerType(), String.valueOf(result.get("status")));
            if (Boolean.TRUE.equals(result.get("success"))) {
                source.setLastSuccessfulSync(Instant.now());
            }
            source.setStatus(String.valueOf(result.get("status")));
            sourceRepository.save(source);
        }
        return results;
    }

    public List<Map<String, Object>> getEstimates(String commodity, String state, String market) {
        return getEstimates(commodity, state, null, market, null);
    }

    public List<Map<String, Object>> getEstimates(String commodity, String state, String district, String market, String variety) {
        List<MarketPrice> records = validRecords();
        if (commodity != null && !commodity.isBlank()) records = records.stream()
                .filter(r -> r.getCropName().toLowerCase(Locale.ROOT).contains(commodity.trim().toLowerCase(Locale.ROOT))).toList();
        if (state != null && !state.isBlank()) records = records.stream()
                .filter(r -> r.getState().equalsIgnoreCase(state.trim())).toList();
        if (district != null && !district.isBlank()) records = records.stream()
                .filter(r -> r.getDistrict() != null && r.getDistrict().equalsIgnoreCase(district.trim())).toList();
        if (market != null && !market.isBlank()) records = records.stream()
                .filter(r -> r.getMarketName().toLowerCase(Locale.ROOT).contains(market.trim().toLowerCase(Locale.ROOT))).toList();
        if (variety != null && !variety.isBlank()) records = records.stream()
                .filter(r -> r.getVariety() != null && r.getVariety().equalsIgnoreCase(variety.trim())).toList();

        Map<String, List<MarketPrice>> grouped = records.stream().collect(Collectors.groupingBy(
                r -> String.join("|", r.getCropName(), Optional.ofNullable(r.getVariety()).orElse(""),
                        Optional.ofNullable(r.getDistrict()).orElse(""), Optional.ofNullable(r.getMarketName()).orElse(""),
                        r.getState(), r.getPriceDate().toString()),
                LinkedHashMap::new, Collectors.toList()));
        return grouped.values().stream().map(rows -> estimate(deduplicateObservations(rows))).toList();
    }

    public List<Map<String, Object>> getHistory(String commodity, String market) {
        if (commodity == null || commodity.isBlank()) return List.of();
        return historyRepository.findByCommodityContainingIgnoreCaseAndMarketNameContainingIgnoreCaseOrderByReportingDateAsc(
                        commodity.trim(), market == null ? "" : market.trim()).stream().map(h -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("commodity", h.getCommodity()); row.put("marketName", h.getMarketName());
                    row.put("estimatedPrice", h.getEstimatedPrice()); row.put("reportingDate", h.getReportingDate());
                    row.put("sourceCount", h.getSourceCount()); return row;
                }).toList();
    }

    public Map<String, Object> compare(String commodity, String state) {
        List<Map<String, Object>> estimates = getEstimates(commodity, state, null);
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("commodity", commodity); result.put("state", state);
        result.put("markets", estimates); result.put("reportedOrCalculated", "CALCULATED_WEIGHTED_MEDIAN");
        result.put("sourceComparisons", getSourceComparison(commodity, state, null));
        result.put("disclaimer", "Representative prices are calculated from validated observations. Transport, quality and commissions are excluded.");
        return result;
    }

    public Map<String, Object> getPrediction(String commodity, String market, int horizonDays) {
        List<PriceHistory> history = historyRepository
                .findByCommodityContainingIgnoreCaseAndMarketNameContainingIgnoreCaseOrderByReportingDateAsc(
                        commodity == null ? "" : commodity.trim(), market == null ? "" : market.trim());
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("commodity", commodity); result.put("marketName", market); result.put("horizonDays", horizonDays);
        if (history.size() < 7) {
            result.put("status", "INSUFFICIENT_HISTORY");
            result.put("message", "At least 7 validated historical estimates are required before generating a prediction.");
            return result;
        }

        int n = history.size();
        LinearFit fit = fitLinear(history, n);
        double slope = fit.slope();
        double intercept = fit.intercept();
        double predicted = Math.max(0, intercept + slope * (n - 1 + Math.max(1, Math.min(30, horizonDays))));
        double residual = Math.sqrt(history.stream().mapToDouble(h -> {
            int i = history.indexOf(h); double error = h.getEstimatedPrice().doubleValue() - (intercept + slope * i); return error * error;
        }).average().orElse(0));
        result.put("status", "AVAILABLE"); result.put("method", "LINEAR_BASELINE");
        result.put("predictedPrice", BigDecimal.valueOf(predicted).setScale(2, RoundingMode.HALF_UP));
        result.put("lowerBound", BigDecimal.valueOf(Math.max(0, predicted - 1.96 * residual)).setScale(2, RoundingMode.HALF_UP));
        result.put("upperBound", BigDecimal.valueOf(predicted + 1.96 * residual).setScale(2, RoundingMode.HALF_UP));
        result.put("trainingObservations", n); result.put("warning", "Prediction is a baseline estimate and is not a guaranteed market price.");
        int holdoutCount = Math.max(1, Math.min(n / 5, 5));
        int trainCount = n - holdoutCount;
        if (trainCount >= 5) {
            LinearFit trainFit = fitLinear(history, trainCount);
            double mae = 0;
            double rmse = 0;
            double mape = 0;
            int validMape = 0;
            for (int i = trainCount; i < n; i++) {
                double actual = history.get(i).getEstimatedPrice().doubleValue();
                double predictedHoldout = Math.max(0, trainFit.intercept() + trainFit.slope() * i);
                double error = Math.abs(actual - predictedHoldout);
                mae += error;
                rmse += error * error;
                if (actual > 0) {
                    mape += error / actual;
                    validMape++;
                }
            }
            int testCount = n - trainCount;
            Map<String, Object> backtest = new LinkedHashMap<>();
            backtest.put("testObservations", testCount);
            backtest.put("mae", BigDecimal.valueOf(mae / testCount).setScale(2, RoundingMode.HALF_UP));
            backtest.put("rmse", BigDecimal.valueOf(Math.sqrt(rmse / testCount)).setScale(2, RoundingMode.HALF_UP));
            backtest.put("mapePct", validMape == 0 ? null :
                    BigDecimal.valueOf((mape / validMape) * 100).setScale(2, RoundingMode.HALF_UP));
            result.put("backtest", backtest);
        }
        return result;
    }

    public List<Map<String, Object>> getSourceComparison(String commodity, String state, String market) {
        List<MarketPrice> records = validRecords();
        if (commodity != null && !commodity.isBlank()) records = records.stream()
                .filter(r -> r.getCropName().toLowerCase(Locale.ROOT).contains(commodity.trim().toLowerCase(Locale.ROOT))).toList();
        if (state != null && !state.isBlank()) records = records.stream()
                .filter(r -> r.getState().equalsIgnoreCase(state.trim())).toList();
        if (market != null && !market.isBlank()) records = records.stream()
                .filter(r -> r.getMarketName().toLowerCase(Locale.ROOT).contains(market.trim().toLowerCase(Locale.ROOT))).toList();
        return records.stream().sorted(Comparator.comparing(MarketPrice::getPriceDate).reversed())
                .map(r -> {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("source", sourceName(r.getDataSource()));
                    row.put("commodity", r.getCropName());
                    row.put("variety", r.getVariety());
                    row.put("state", r.getState());
                    row.put("district", r.getDistrict());
                    row.put("marketName", r.getMarketName());
                    row.put("minimumPrice", r.getMinPrice());
                    row.put("maximumPrice", r.getMaxPrice());
                    row.put("reportedPrice", r.getAvgPrice());
                    row.put("unit", r.getUnit());
                    row.put("arrivalQuantity", r.getArrivalQuantity());
                    row.put("reportingDate", r.getPriceDate());
                    row.put("retrievedAt", r.getRetrievedAt());
                    row.put("isDemoData", r.isDemoData());
                    row.put("status", r.isDemoData() ? "DEMO" : "VERIFIED");
                    return row;
                }).toList();
    }

    @Transactional
    public int persistEstimates(String commodity, String state) {
        int saved = 0;
        for (Map<String, Object> row : getEstimates(commodity, state, null)) {
            PriceEstimate estimate = new PriceEstimate();
            estimate.setCommodity((String) row.get("commodity")); estimate.setState((String) row.get("state"));
            estimate.setVariety((String) row.get("variety")); estimate.setDistrict((String) row.get("district"));
            estimate.setMarketName((String) row.get("marketName")); estimate.setEstimatedPrice((BigDecimal) row.get("estimatedPrice"));
            estimate.setMinimumPrice((BigDecimal) row.get("minimumPrice")); estimate.setMaximumPrice((BigDecimal) row.get("maximumPrice"));
            estimate.setConfidenceScore((BigDecimal) row.get("confidenceScore"));
            estimate.setObservationCount(((Number) row.get("observationCount")).intValue());
            estimate.setIndependentSourceCount(((Number) row.get("independentSourceCount")).intValue());
            estimate.setCalculationMethod((String) row.get("calculationMethod"));
            estimateRepository.save(estimate); saved++;
            LocalDate reportingDate = (LocalDate) row.get("latestReportingDate");
            if (historyRepository.findFirstByCommodityIgnoreCaseAndMarketNameIgnoreCaseAndReportingDate(
                    estimate.getCommodity(), estimate.getMarketName(), reportingDate).isEmpty()) {
                PriceHistory history = new PriceHistory();
                history.setCommodity(estimate.getCommodity());
                history.setMarketName(estimate.getMarketName());
                history.setEstimatedPrice(estimate.getEstimatedPrice());
                history.setReportingDate(reportingDate);
                history.setSourceCount(estimate.getIndependentSourceCount());
                historyRepository.save(history);
            }
        }
        return saved;
    }

    private List<MarketPrice> validRecords() {
        List<MarketPrice> all = marketPriceRepository.findAllByOrderByPriceDateAsc();
        boolean hasLive = all.stream().anyMatch(r -> !r.isDemoData());
        return all.stream().filter(r -> !hasLive || !r.isDemoData())
                .filter(r -> r.getCropName() != null && r.getMarketName() != null && r.getState() != null)
                .filter(r -> r.getAvgPrice() != null && r.getAvgPrice().compareTo(MIN_PRICE) >= 0 && r.getAvgPrice().compareTo(MAX_PRICE) <= 0)
                .toList();
    }

    private Map<String, Object> estimate(List<MarketPrice> rows) {
        rows = rows.stream().sorted(Comparator.comparing(MarketPrice::getPriceDate)).toList();
        rows = trimOutliersIqrRows(rows);
        BigDecimal representative = weightedMedian(rows);
        BigDecimal min = rows.stream().map(MarketPrice::getMinPrice).min(BigDecimal::compareTo).orElse(representative);
        BigDecimal max = rows.stream().map(MarketPrice::getMaxPrice).max(BigDecimal::compareTo).orElse(representative);
        int sources = independentSourceCount(rows);
        long age = rows.get(rows.size() - 1).getPriceDate() == null ? 99 :
                ChronoUnit.DAYS.between(rows.get(rows.size() - 1).getPriceDate(), LocalDate.now());
        BigDecimal confidence = BigDecimal.valueOf(Math.min(100, Math.max(20,
                45 + Math.min(25, rows.size() * 5) + Math.min(20, sources * 10) - Math.min(30, Math.max(0, age) * 3))));
        Map<String, Object> row = new LinkedHashMap<>();
        row.put("commodity", rows.get(0).getCropName()); row.put("state", rows.get(0).getState());
        row.put("district", rows.get(0).getDistrict()); row.put("variety", rows.get(0).getVariety());
        row.put("marketName", rows.get(0).getMarketName()); row.put("estimatedPrice", representative);
        row.put("minimumPrice", min); row.put("maximumPrice", max); row.put("unit", rows.get(0).getUnit());
        row.put("latestReportingDate", rows.get(rows.size() - 1).getPriceDate()); row.put("observationCount", rows.size());
        row.put("independentSourceCount", sources); row.put("confidenceScore", confidence);
        row.put("calculationMethod", "WEIGHTED_MEDIAN_WITH_SOURCE_DEDUPLICATION");
        row.put("reportedValue", rows.size() == 1 && sources == 1); row.put("sourceNames", rows.stream().map(r -> sourceName(r.getDataSource())).distinct().toList());
        return row;
    }

    private BigDecimal weightedMedian(List<MarketPrice> rows) {
        List<MarketPrice> trimmed = trimOutliersIqrRows(rows);
        List<MarketPrice> sorted = trimmed.stream().sorted(Comparator.comparing(MarketPrice::getAvgPrice)).toList();
        double total = sorted.stream().mapToDouble(this::sourceWeight).sum();
        double running = 0;
        for (MarketPrice row : sorted) {
            running += sourceWeight(row);
            if (running >= total / 2) return row.getAvgPrice().setScale(2, RoundingMode.HALF_UP);
        }
        return sorted.get(sorted.size() - 1).getAvgPrice().setScale(2, RoundingMode.HALF_UP);
    }

    private List<MarketPrice> deduplicateObservations(List<MarketPrice> rows) {
        Map<String, MarketPrice> unique = new LinkedHashMap<>();
        for (MarketPrice row : rows.stream()
                .sorted(Comparator.comparing(MarketPrice::getRetrievedAt, Comparator.nullsLast(Comparator.naturalOrder())).reversed())
                .toList()) {
            String source = sourceName(row.getDataSource());
            String sourceRecord = row.getSourceRecordId();
            String key = sourceRecord != null && !sourceRecord.isBlank()
                    ? source + "|" + sourceRecord
                    : source + "|" + row.getCropName() + "|" + row.getVariety() + "|" + row.getDistrict()
                    + "|" + row.getMarketName() + "|" + row.getState() + "|" + row.getPriceDate() + "|" + row.getAvgPrice();
            unique.putIfAbsent(key, row);
        }
        return new ArrayList<>(unique.values());
    }

    private int independentSourceCount(List<MarketPrice> rows) {
        Set<String> independent = rows.stream()
                .map(r -> sourceName(r.getDataSource()))
                .filter(s -> !"CEDA".equalsIgnoreCase(s))
                .collect(Collectors.toSet());
        return independent.size();
    }

    private List<MarketPrice> trimOutliersIqrRows(List<MarketPrice> rows) {
        if (rows.size() < 4) return rows;
        List<BigDecimal> sorted = rows.stream().map(MarketPrice::getAvgPrice).sorted().toList();
        BigDecimal q1 = sorted.get(sorted.size() / 4);
        BigDecimal q3 = sorted.get((sorted.size() * 3) / 4);
        BigDecimal iqr = q3.subtract(q1);
        if (iqr.compareTo(BigDecimal.ZERO) <= 0) return rows;
        BigDecimal low = q1.subtract(iqr.multiply(BigDecimal.valueOf(1.5)));
        BigDecimal high = q3.add(iqr.multiply(BigDecimal.valueOf(1.5)));
        List<MarketPrice> filtered = rows.stream()
                .filter(r -> r.getAvgPrice().compareTo(low) >= 0 && r.getAvgPrice().compareTo(high) <= 0)
                .toList();
        return filtered.isEmpty() ? rows : filtered;
    }

    private String sourceName(String source) {
        return source == null || source.isBlank() ? "UNKNOWN" : source.split(" \\(")[0].trim();
    }

    private double sourceWeight(MarketPrice row) {
        String source = sourceName(row.getDataSource());
        double reliability = source.equalsIgnoreCase("AGMARKNET") ? 1.0
                : source.equalsIgnoreCase("e-NAM") ? 0.95
                : source.equalsIgnoreCase("CEDA") ? 0.7 : 0.5;
        long age = row.getPriceDate() == null ? 99 :
                ChronoUnit.DAYS.between(row.getPriceDate(), LocalDate.now());
        double freshness = age <= 1 ? 1.0 : age <= 3 ? 0.95 : age <= 7 ? 0.85 : age <= 30 ? 0.65 : 0.4;
        return reliability * freshness;
    }

    private LinearFit fitLinear(List<PriceHistory> history, int count) {
        double sumX = 0;
        double sumY = 0;
        double sumXY = 0;
        double sumXX = 0;
        for (int i = 0; i < count; i++) {
            double y = history.get(i).getEstimatedPrice().doubleValue();
            sumX += i;
            sumY += y;
            sumXY += i * y;
            sumXX += i * i;
        }
        double denominator = count * sumXX - sumX * sumX;
        double slope = denominator == 0 ? 0 : (count * sumXY - sumX * sumY) / denominator;
        double intercept = (sumY - slope * sumX) / count;
        return new LinearFit(slope, intercept);
    }

    private record LinearFit(double slope, double intercept) { }
}
