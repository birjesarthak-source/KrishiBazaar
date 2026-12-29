package com.agribazaar.analytics;

import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class MarketDataProviderRegistryTest {
    @Test
    void oneProviderFailureDoesNotStopOtherProviders() {
        MarketDataProvider success = provider("SUCCESS", Map.of(
                "source", "SUCCESS", "status", "ACTIVE", "success", true, "message", "ok"
        ));
        MarketDataProvider failure = provider("FAILURE", null);
        MarketDataProviderRegistry registry = new MarketDataProviderRegistry(List.of(success, failure));

        List<Map<String, Object>> results = registry.syncAll(null, "Karnataka");

        assertEquals(2, results.size());
        assertTrue((Boolean) results.get(0).get("success"));
        assertEquals("ERROR", results.get(1).get("status"));
    }

    private MarketDataProvider provider(String name, Map<String, Object> result) {
        return new MarketDataProvider() {
            @Override public String sourceName() { return name; }
            @Override public String providerType() { return "TEST"; }
            @Override public boolean isConfigured() { return true; }
            @Override public Map<String, Object> sync(String commodity, String state) {
                if (result == null) throw new IllegalStateException("provider failed");
                return result;
            }
        };
    }
}
