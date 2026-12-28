package com.agribazaar.analytics;

import com.fasterxml.jackson.databind.JsonNode;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.time.Instant;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class WeatherAdvisoryService {

    private static final Logger log = LoggerFactory.getLogger(WeatherAdvisoryService.class);
    private static final long CACHE_TTL_SECONDS = 1800;
    private static final String SOURCE_NAME = "Open-Meteo Weather API (Free, Real-Time)";

    private record RegionCoords(String state, String hub, double lat, double lon) {}
    private record CachedWeather(Instant fetchedAt, Map<String, Object> data) {}

    private static final Map<String, RegionCoords> FARM_HUBS = Map.ofEntries(
            Map.entry("karnataka", new RegionCoords("Karnataka", "Kolar", 13.1367, 78.1292)),
            Map.entry("maharashtra", new RegionCoords("Maharashtra", "Nashik", 20.1456, 74.2319)),
            Map.entry("punjab", new RegionCoords("Punjab", "Ludhiana", 30.7885, 75.4744)),
            Map.entry("madhya pradesh", new RegionCoords("Madhya Pradesh", "Indore", 22.7196, 75.8577)),
            Map.entry("gujarat", new RegionCoords("Gujarat", "Rajkot", 22.3039, 70.8022)),
            Map.entry("tamil nadu", new RegionCoords("Tamil Nadu", "Coimbatore", 11.0168, 76.9558)),
            Map.entry("andhra pradesh", new RegionCoords("Andhra Pradesh", "Guntur", 16.3067, 80.4365)),
            Map.entry("telangana", new RegionCoords("Telangana", "Warangal", 17.9689, 79.5941)),
            Map.entry("uttar pradesh", new RegionCoords("Uttar Pradesh", "Agra", 27.1767, 78.0081)),
            Map.entry("odisha", new RegionCoords("Odisha", "Cuttack", 20.4625, 85.8830)),
            Map.entry("kerala", new RegionCoords("Kerala", "Wayanad", 11.6854, 76.1320)),
            Map.entry("haryana", new RegionCoords("Haryana", "Karnal", 29.6857, 76.9905)),
            Map.entry("rajasthan", new RegionCoords("Rajasthan", "Jaipur", 26.9124, 75.7873)),
            Map.entry("west bengal", new RegionCoords("West Bengal", "Burdwan", 23.2324, 87.8615))
    );

    private final RestClient restClient;
    private final Map<String, CachedWeather> cache = new ConcurrentHashMap<>();

    public WeatherAdvisoryService() {
        this.restClient = RestClient.create();
    }

    public Map<String, Object> getAgroWeather(String state) {
        return getAgroWeather(state, null);
    }

    public Map<String, Object> getAgroWeather(String state, String district) {
        RegionCoords hub;
        if (district != null && !district.isBlank()) {
            KarnatakaAgroProfile.DistrictProfile dp = KarnatakaAgroProfile.resolve(district);
            hub = new RegionCoords("Karnataka", dp.name(), dp.lat(), dp.lon());
        } else {
            String sKey = (state == null || state.isBlank()) ? "karnataka" : state.trim().toLowerCase(Locale.ROOT);
            if ("karnataka".equals(sKey)) {
                KarnatakaAgroProfile.DistrictProfile dp = KarnatakaAgroProfile.resolve("Kolar");
                hub = new RegionCoords("Karnataka", dp.name(), dp.lat(), dp.lon());
            } else {
                hub = FARM_HUBS.getOrDefault(sKey, FARM_HUBS.get("karnataka"));
            }
        }
        String cacheKey = (hub.state() + ":" + hub.hub()).toLowerCase(Locale.ROOT);

        CachedWeather cached = cache.get(cacheKey);
        if (cached != null && Instant.now().minusSeconds(CACHE_TTL_SECONDS).isBefore(cached.fetchedAt())) {
            return cached.data();
        }

        try {
            String url = String.format(
                    Locale.ROOT,
                    "https://api.open-meteo.com/v1/forecast?latitude=%.4f&longitude=%.4f"
                            + "&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,relative_humidity_2m_mean,et0_fao_evapotranspiration"
                            + "&timezone=Asia/Kolkata&forecast_days=7",
                    hub.lat(), hub.lon()
            );

            JsonNode root = restClient.get().uri(url).retrieve().body(JsonNode.class);
            if (root == null || !root.has("daily")) {
                return unavailablePayload(hub, "Weather response missing daily forecast.");
            }

            JsonNode daily = root.get("daily");
            JsonNode dates = daily.path("time");
            JsonNode tMax = daily.path("temperature_2m_max");
            JsonNode tMin = daily.path("temperature_2m_min");
            JsonNode rain = daily.path("precipitation_sum");
            JsonNode humidity = daily.path("relative_humidity_2m_mean");
            JsonNode et0 = daily.path("et0_fao_evapotranspiration");

            double sumMax = 0, sumMin = 0, totalRain = 0, sumHum = 0, sumEt0 = 0;
            int days = Math.min(7, dates.size());
            List<Map<String, Object>> forecast = new ArrayList<>();

            for (int i = 0; i < days; i++) {
                double dMax = tMax.path(i).asDouble(0);
                double dMin = tMin.path(i).asDouble(0);
                double dRain = rain.path(i).asDouble(0);
                double dHum = humidity.path(i).asDouble(0);
                double dEt0 = et0.path(i).asDouble(0);

                sumMax += dMax; sumMin += dMin; totalRain += dRain; sumHum += dHum; sumEt0 += dEt0;

                Map<String, Object> day = new LinkedHashMap<>();
                day.put("date", dates.path(i).asText(""));
                day.put("maxTempC", round1(dMax));
                day.put("minTempC", round1(dMin));
                day.put("rainfallMm", round1(dRain));
                day.put("humidityPct", Math.round(dHum));
                day.put("evapotranspirationMm", round1(dEt0));
                forecast.add(day);
            }

            double avgMax = days > 0 ? sumMax / days : 0;
            double avgMin = days > 0 ? sumMin / days : 0;
            double avgHum = days > 0 ? sumHum / days : 0;
            double avgEt0 = days > 0 ? sumEt0 / days : 0;

            List<String> advisories = buildAdvisories(avgMax, avgMin, totalRain, avgHum, avgEt0);
            String riskLevel = computeRiskLevel(avgMax, totalRain, avgHum);

            Map<String, Object> result = new LinkedHashMap<>();
            result.put("available", true);
            result.put("source", SOURCE_NAME);
            result.put("state", hub.state());
            result.put("hub", hub.hub());
            result.put("latitude", hub.lat());
            result.put("longitude", hub.lon());
            result.put("avgMaxTempC", round1(avgMax));
            result.put("avgMinTempC", round1(avgMin));
            result.put("totalRainfall7dMm", round1(totalRain));
            result.put("avgHumidityPct", Math.round(avgHum));
            result.put("avgEvapotranspirationMm", round1(avgEt0));
            result.put("weatherRiskLevel", riskLevel);
            result.put("advisories", advisories);
            result.put("dailyForecast", forecast);
            result.put("updatedAt", Instant.now().toString());

            cache.put(cacheKey, new CachedWeather(Instant.now(), result));
            return result;
        } catch (Exception ex) {
            log.warn("Open-Meteo weather fetch failed for {}: {}", hub.state(), ex.getMessage());
            return unavailablePayload(hub, "Live weather service temporarily unreachable.");
        }
    }

    public List<String> getSupportedStates() {
        return FARM_HUBS.values().stream().map(RegionCoords::state).sorted().toList();
    }

    public List<String> getKarnatakaDistricts() {
        return KarnatakaAgroProfile.allDistrictNames();
    }

    private List<String> buildAdvisories(double avgMax, double avgMin, double totalRain, double avgHum, double avgEt0) {
        List<String> tips = new ArrayList<>();
        if (totalRain >= 35) {
            tips.add("Heavy 7-day rain forecast (" + round1(totalRain) + " mm): prioritize drainage, avoid harvesting perishables in wet hours, and protect stored onions/grains.");
        } else if (totalRain >= 10) {
            tips.add("Moderate rain expected (" + round1(totalRain) + " mm): plan irrigation conservatively and check leaf wetness for fungal disease.");
        } else {
            tips.add("Dry 7-day window (" + round1(totalRain) + " mm rain): favorable for harvesting, sun-drying grains/pulses, and farm-gate pickups.");
        }

        if (avgMax >= 36) {
            tips.add("Heat stress risk (avg high " + round1(avgMax) + "°C): irrigate during early morning/evening and schedule leafy vegetable dispatch early.");
        } else if (avgMin > 0 && avgMin <= 10) {
            tips.add("Cool night temperatures (avg low " + round1(avgMin) + "°C): watch frost-sensitive crops like tomato, chilli, and potato.");
        }

        if (avgHum >= 78) {
            tips.add("High humidity (" + Math.round(avgHum) + "%): elevated fungal/blight risk for tomato, onion, and grapes — ensure airflow.");
        }

        if (avgEt0 >= 5.0 && totalRain < 10) {
            tips.add("High water demand (ET0 " + round1(avgEt0) + " mm/day): consider drip/mulch irrigation to conserve soil moisture.");
        }
        return tips;
    }

    private String computeRiskLevel(double avgMax, double totalRain, double avgHum) {
        int score = 0;
        if (totalRain >= 35) score += 2;
        else if (totalRain >= 15) score += 1;
        if (avgMax >= 36) score += 2;
        if (avgHum >= 80) score += 1;
        if (score >= 3) return "HIGH";
        if (score >= 1) return "MODERATE";
        return "LOW";
    }

    private Map<String, Object> unavailablePayload(RegionCoords hub, String reason) {
        Map<String, Object> fallback = new LinkedHashMap<>();
        fallback.put("available", false);
        fallback.put("source", SOURCE_NAME);
        fallback.put("state", hub.state());
        fallback.put("hub", hub.hub());
        fallback.put("message", reason);
        fallback.put("advisories", List.of());
        fallback.put("dailyForecast", List.of());
        return fallback;
    }

    private double round1(double v) {
        return Math.round(v * 10.0) / 10.0;
    }
}
