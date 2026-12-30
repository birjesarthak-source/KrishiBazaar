package com.agribazaar.analytics;

import org.springframework.stereotype.Component;

import java.util.Map;

@Component
public class CedaProvider implements MarketDataProvider {
    @Override
    public String sourceName() {
        return "CEDA";
    }

    @Override
    public String providerType() {
        return "HISTORICAL_DATA";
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
                "message", "CEDA historical dashboard has no verified permitted API/download method."
        );
    }
}
