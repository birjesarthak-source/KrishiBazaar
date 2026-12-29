package com.agribazaar.analytics;

import org.springframework.stereotype.Service;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class MarketDataProviderRegistry {
    private final Map<String, MarketDataProvider> providers;

    public MarketDataProviderRegistry(List<MarketDataProvider> providerList) {
        Map<String, MarketDataProvider> map = new LinkedHashMap<>();
        for (MarketDataProvider provider : providerList) {
            map.put(provider.sourceName().toLowerCase(), provider);
        }
        this.providers = Map.copyOf(map);
    }

    public List<MarketDataProvider> all() {
        return List.copyOf(providers.values());
    }

    public MarketDataProvider get(String sourceName) {
        return providers.get(sourceName.toLowerCase());
    }

    public List<Map<String, Object>> syncAll(String commodity, String state) {
        return all().stream().map(provider -> {
            try {
                Map<String, Object> result = new LinkedHashMap<>(provider.sync(commodity, state));
                result.putIfAbsent("source", provider.sourceName());
                result.putIfAbsent("status", provider.isConfigured() ? "ACTIVE" : "UNAVAILABLE");
                result.putIfAbsent("success", false);
                return result;
            } catch (Exception ex) {
                return Map.<String, Object>of(
                        "source", provider.sourceName(),
                        "status", "ERROR",
                        "success", false,
                        "message", "Provider sync failed: " + ex.getMessage()
                );
            }
        }).toList();
    }
}
