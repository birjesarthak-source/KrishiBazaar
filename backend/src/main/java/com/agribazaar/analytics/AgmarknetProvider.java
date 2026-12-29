package com.agribazaar.analytics;

import org.springframework.stereotype.Component;
import java.util.Map;

/** AGMARKNET adapter backed by the existing Data.gov.in integration. */
@Component
public class AgmarknetProvider implements MarketDataProvider {
    private final DataGovMandiService dataGovMandiService;
    public AgmarknetProvider(DataGovMandiService dataGovMandiService) { this.dataGovMandiService = dataGovMandiService; }
    @Override public String sourceName() { return "AGMARKNET"; }
    @Override public String providerType() { return "OFFICIAL_API"; }
    @Override public boolean isConfigured() { return dataGovMandiService.isServerKeyConfigured(); }
    @Override public Map<String, Object> sync(String commodity, String state) {
        if (!isConfigured()) {
            return Map.of(
                    "source", sourceName(),
                    "status", "UNAVAILABLE",
                    "success", false,
                    "message", "DATAGOV_API_KEY is not configured."
            );
        }
        try {
            Map<String, Object> result = dataGovMandiService.syncLiveMandiPrices(commodity, state);
            result.put("source", sourceName());
            result.put("status", "ACTIVE");
            result.put("success", true);
            return result;
        } catch (Exception ex) {
            return Map.of(
                    "source", sourceName(),
                    "status", "ERROR",
                    "success", false,
                    "message", "AGMARKNET sync failed: " + ex.getMessage()
            );
        }
    }
}
