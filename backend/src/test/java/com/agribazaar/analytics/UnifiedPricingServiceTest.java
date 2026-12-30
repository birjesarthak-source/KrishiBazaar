package com.agribazaar.analytics;

import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

class UnifiedPricingServiceTest {

    @Test
    void usesProvisionalFallbackWhenNoActualRetailDataExists() {
        RetailPriceRecordRepository retailRepo = Mockito.mock(RetailPriceRecordRepository.class);
        PriceSyncLogRepository logRepo = Mockito.mock(PriceSyncLogRepository.class);
        when(retailRepo.findByCommodityIgnoreCaseOrderByReportDateDesc("Tomato")).thenReturn(List.of());

        UnifiedPricingService service = new UnifiedPricingService(retailRepo, null, logRepo, null);
        Map<String, Object> rec = service.buildFarmerRecommendation(
                "Tomato", "Karnataka", "Kolar", BigDecimal.valueOf(20), BigDecimal.valueOf(23));

        assertTrue((Boolean) rec.get("available"));
        assertFalse((Boolean) rec.get("retailBelowMandiDiscrepancy"));
        assertEquals(new BigDecimal("20"), rec.get("recommendedMinPerKg"));
        assertEquals(new BigDecimal("23.50"), rec.get("sweetSpotPerKg"));

        @SuppressWarnings("unchecked")
        Map<String, Object> retail = (Map<String, Object>) rec.get("retailBenchmark");
        assertTrue((Boolean) retail.get("isEstimated"));
        assertEquals(new BigDecimal("27.00"), retail.get("retailPricePerKg"));
        assertEquals(new BigDecimal("4.00"), rec.get("customerSavingsVsRetailPerKg"));
        assertEquals(new BigDecimal("3.00"), rec.get("farmerGainVsMandiPerKg"));
    }

    @Test
    void prefersActualGovernmentRetailAndFlagsDiscrepancyIfBelowMandi() {
        RetailPriceRecordRepository retailRepo = Mockito.mock(RetailPriceRecordRepository.class);
        PriceSyncLogRepository logRepo = Mockito.mock(PriceSyncLogRepository.class);

        RetailPriceRecord record = new RetailPriceRecord();
        record.setCommodity("Onion");
        record.setState("Karnataka");
        record.setCentre("Bengaluru");
        record.setDistrict("Bengaluru Urban");
        record.setRetailPrice(new BigDecimal("25.00"));
        record.setReportDate(LocalDate.now());
        record.setGeographicScope("CENTRE");
        when(retailRepo.findByCommodityIgnoreCaseOrderByReportDateDesc("Onion")).thenReturn(List.of(record));

        UnifiedPricingService service = new UnifiedPricingService(retailRepo, null, logRepo, null);
        Map<String, Object> rec = service.buildFarmerRecommendation(
                "Onion", "Karnataka", "Bengaluru", new BigDecimal("30.00"), null);

        assertTrue((Boolean) rec.get("retailBelowMandiDiscrepancy"));
        assertNotNull(rec.get("advisoryWarning"));
    }
}
