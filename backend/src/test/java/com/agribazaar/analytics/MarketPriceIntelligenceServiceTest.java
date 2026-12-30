package com.agribazaar.analytics;

import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class MarketPriceIntelligenceServiceTest {
    @Test
    void groupsByReportingDateAndUsesIqrTrimmedWeightedMedian() {
        MarketPriceRepository marketRepo = mock(MarketPriceRepository.class);
        PriceSourceRepository sourceRepo = mock(PriceSourceRepository.class);
        PriceEstimateRepository estimateRepo = mock(PriceEstimateRepository.class);
        PriceHistoryRepository historyRepo = mock(PriceHistoryRepository.class);
        MarketDataProviderRegistry registry = new MarketDataProviderRegistry(List.of());
        when(marketRepo.findAllByOrderByPriceDateAsc()).thenReturn(List.of(
                row("Tomato", "Kolar", "Kolar APMC", 100, LocalDate.of(2026, 12, 28)),
                row("Tomato", "Kolar", "Kolar APMC", 110, LocalDate.of(2026, 12, 28)),
                row("Tomato", "Kolar", "Kolar APMC", 120, LocalDate.of(2026, 12, 28)),
                row("Tomato", "Kolar", "Kolar APMC", 130, LocalDate.of(2026, 12, 28)),
                row("Tomato", "Kolar", "Kolar APMC", 140, LocalDate.of(2026, 12, 28)),
                row("Tomato", "Kolar", "Kolar APMC", 150, LocalDate.of(2026, 12, 28)),
                row("Tomato", "Kolar", "Kolar APMC", 160, LocalDate.of(2026, 12, 28)),
                row("Tomato", "Kolar", "Kolar APMC", 10000, LocalDate.of(2026, 12, 28)),
                row("Tomato", "Kolar", "Kolar APMC", 130, LocalDate.of(2026, 12, 27))
        ));

        MarketPriceIntelligenceService service = new MarketPriceIntelligenceService(
                marketRepo, sourceRepo, estimateRepo, historyRepo, registry
        );
        List<Map<String, Object>> estimates = service.getEstimates("Tomato", "Karnataka", "Kolar APMC");

        assertEquals(2, estimates.size());
        Map<String, Object> latest = estimates.stream()
                .filter(e -> LocalDate.of(2026, 12, 28).equals(e.get("latestReportingDate")))
                .findFirst().orElseThrow();
        assertEquals(BigDecimal.valueOf(130).setScale(2), latest.get("estimatedPrice"));
        assertEquals(7, latest.get("observationCount"));
    }

    private MarketPrice row(String crop, String district, String market, int price, LocalDate date) {
        MarketPrice row = new MarketPrice();
        row.setCropName(crop);
        row.setVariety("");
        row.setDistrict(district);
        row.setMarketName(market);
        row.setState("Karnataka");
        row.setMinPrice(BigDecimal.valueOf(price));
        row.setMaxPrice(BigDecimal.valueOf(price));
        row.setAvgPrice(BigDecimal.valueOf(price));
        row.setUnit("quintal");
        row.setPriceDate(date);
        row.setDataSource("AGMARKNET (data.gov.in Official API)");
        row.setDemoData(false);
        return row;
    }
}
