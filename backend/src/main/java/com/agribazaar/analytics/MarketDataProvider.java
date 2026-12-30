package com.agribazaar.analytics;

import java.util.Map;

/** Common contract for every agricultural market-price provider. */
public interface MarketDataProvider {
    String sourceName();
    String providerType();
    boolean isConfigured();
    Map<String, Object> sync(String commodity, String state);
}
