package com.agribazaar.analytics;

import org.junit.jupiter.api.Test;
import org.mockito.Mockito;

import java.io.ByteArrayInputStream;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

class DocaRetailPriceServiceTest {

    @Test
    void validatesSkipsInvalidAndDuplicateRowsDuringCsvImport() {
        RetailPriceRecordRepository retailRepo = Mockito.mock(RetailPriceRecordRepository.class);
        PriceSyncLogRepository logRepo = Mockito.mock(PriceSyncLogRepository.class);

        when(retailRepo.findByCommodityIgnoreCaseAndStateIgnoreCaseAndCentreIgnoreCaseAndReportDateAndSourceName(
                "Tomato", "Karnataka", "Bengaluru", LocalDate.of(2026, 12, 30), DocaRetailPriceService.SOURCE_NAME))
                .thenReturn(Optional.empty());
        when(retailRepo.findByCommodityIgnoreCaseAndStateIgnoreCaseAndCentreIgnoreCaseAndReportDateAndSourceName(
                "Onion", "Karnataka", "Mysuru", LocalDate.of(2026, 12, 30), DocaRetailPriceService.SOURCE_NAME))
                .thenReturn(Optional.of(new RetailPriceRecord()));
        when(retailRepo.save(any())).thenAnswer(i -> i.getArgument(0));
        when(logRepo.save(any())).thenAnswer(i -> i.getArgument(0));

        String csv = """
                commodity,state,centre,district,retail_price,wholesale_price,unit,report_date,geographic_scope
                Tomato,Karnataka,Bengaluru,Bengaluru Urban,34.00,26.00,kg,2026-12-30,CENTRE
                Onion,Karnataka,Mysuru,Mysuru,40.00,30.00,kg,2026-12-30,CENTRE
                Potato,Karnataka,Kolar,Kolar,-5.00,,kg,2026-12-30,CENTRE
                """;

        DocaRetailPriceService service = new DocaRetailPriceService(retailRepo, logRepo);
        Map<String, Object> result = service.importCsv(
                new ByteArrayInputStream(csv.getBytes(StandardCharsets.UTF_8)),
                DocaRetailPriceService.OFFICIAL_PORTAL,
                "MANUAL_ADMIN"
        );

        assertEquals("SUCCESS_NEW_DATA", result.get("status"));
        assertEquals(3, result.get("recordsFetched"));
        assertEquals(1, result.get("recordsSaved"));
        assertEquals(2, result.get("recordsSkipped"));
    }
}
