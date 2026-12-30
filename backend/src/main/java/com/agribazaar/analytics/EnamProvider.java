package com.agribazaar.analytics;

import org.springframework.stereotype.Component;

import java.util.Map;

@Component
public class EnamProvider implements MarketDataProvider {
    @Override
    public String sourceName() {
        return "e-NAM";
    }

    @Override
    public String providerType() {
        return "OFFICIAL_API";
    }

    @Override
    public boolean isConfigured() {
        return false;
    }

    @Override
    public Map<String, Object> sync(String commodity, String state) {
        return Map.of(
                "source", sourceName(),
                "status", "UNAVAILABLE",
                "success", false,
                "message", "No permitted official e-NAM market-price API has been verified."
        );
    }
}
