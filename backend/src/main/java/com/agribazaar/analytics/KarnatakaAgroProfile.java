package com.agribazaar.analytics;

import java.util.*;

/** Complete reference profile for all 31 official districts of Karnataka. */
public final class KarnatakaAgroProfile {

    public record DistrictProfile(
            String name,
            double lat,
            double lon,
            String agroZone,
            String soilType,
            List<String> signatureCrops,
            Map<String, List<String>> seasonalCrops
    ) {}

    private static final List<DistrictProfile> ALL_DISTRICTS = List.of(
            new DistrictProfile("Bagalkot", 16.1691, 75.6615, "Northern Dry Zone", "Medium-deep black soil",
                    List.of("Sugarcane", "Onion", "Wheat", "Bengal Gram", "Pomegranate", "Maize"),
                    Map.of("Rabi", List.of("Wheat", "Bengal Gram", "Onion", "Sorghum", "Sunflower"),
                            "Kharif", List.of("Sugarcane", "Maize", "Groundnut", "Cotton", "Green Gram"),
                            "Zaid (Summer)", List.of("Groundnut", "Onion", "Pomegranate", "Watermelon"))),
            new DistrictProfile("Ballari", 15.1394, 76.9214, "Northern Dry Zone", "Red & black soils",
                    List.of("Cotton", "Chilli", "Paddy", "Maize", "Groundnut", "Onion"),
                    Map.of("Rabi", List.of("Bengal Gram", "Sunflower", "Onion", "Sorghum", "Green Chilli"),
                            "Kharif", List.of("Cotton", "Paddy", "Maize", "Groundnut", "Red Chilli"),
                            "Zaid (Summer)", List.of("Groundnut", "Paddy", "Watermelon", "Sesame"))),
            new DistrictProfile("Belagavi", 15.8497, 74.4977, "Northern Transition Zone", "Deep black & laterite",
                    List.of("Sugarcane", "Soybean", "Potato", "Onion", "Maize", "Wheat"),
                    Map.of("Rabi", List.of("Wheat", "Bengal Gram", "Onion", "Potato", "Sorghum"),
                            "Kharif", List.of("Sugarcane", "Soybean", "Maize", "Groundnut", "Paddy"),
                            "Zaid (Summer)", List.of("Groundnut", "Onion", "Vegetables", "Tomato"))),
            new DistrictProfile("Bengaluru Rural", 13.2846, 77.6078, "Eastern Dry Zone", "Red sandy loam",
                    List.of("Ragi", "Tomato", "Beans", "Mango", "Grapes", "Potato"),
                    Map.of("Rabi", List.of("Tomato", "Potato", "Carrot", "Cabbage", "Beans"),
                            "Kharif", List.of("Ragi", "Maize", "Tomato", "Red Gram", "Groundnut"),
                            "Zaid (Summer)", List.of("Tomato", "Cucumber", "Watermelon", "Drumstick"))),
            new DistrictProfile("Bengaluru Urban", 12.9716, 77.5946, "Eastern Dry Zone", "Red loamy soil",
                    List.of("Tomato", "Leafy Greens", "Carrot", "Ragi", "Capsicum", "Coriander"),
                    Map.of("Rabi", List.of("Tomato", "Spinach", "Carrot", "Cauliflower", "Capsicum"),
                            "Kharif", List.of("Tomato", "Beans", "Ragi", "Cucumber", "Brinjal"),
                            "Zaid (Summer)", List.of("Leafy Greens", "Cucumber", "Bottle Gourd", "Tomato"))),
            new DistrictProfile("Bidar", 17.9104, 77.5199, "North Eastern Transition Zone", "Red lateritic & black",
                    List.of("Red Gram", "Soybean", "Bengal Gram", "Sugarcane", "Wheat", "Ginger"),
                    Map.of("Rabi", List.of("Bengal Gram", "Wheat", "Sorghum", "Safflower", "Onion"),
                            "Kharif", List.of("Red Gram", "Soybean", "Green Gram", "Black Gram", "Sugarcane"),
                            "Zaid (Summer)", List.of("Green Gram", "Groundnut", "Onion", "Vegetables"))),
            new DistrictProfile("Chamarajanagar", 11.9261, 76.9437, "Southern Dry Zone", "Red & black loam",
                    List.of("Turmeric", "Banana", "Sugarcane", "Maize", "Cotton", "Onion"),
                    Map.of("Rabi", List.of("Turmeric", "Onion", "Bengal Gram", "Tomato", "Sorghum"),
                            "Kharif", List.of("Maize", "Cotton", "Banana", "Sugarcane", "Groundnut"),
                            "Zaid (Summer)", List.of("Banana", "Cucumber", "Watermelon", "Green Chilli"))),
            new DistrictProfile("Chikkaballapur", 13.4355, 77.7315, "Eastern Dry Zone", "Red sandy loam",
                    List.of("Tomato", "Potato", "Grapes", "Mango", "Groundnut", "Ragi"),
                    Map.of("Rabi", List.of("Potato", "Tomato", "Carrot", "Cabbage", "Beans"),
                            "Kharif", List.of("Tomato", "Groundnut", "Ragi", "Maize", "Green Chilli"),
                            "Zaid (Summer)", List.of("Tomato", "Mango", "Watermelon", "Cucumber"))),
            new DistrictProfile("Chikkamagaluru", 13.3161, 75.7720, "Hilly (Malnad) Zone", "Forest loam & red",
                    List.of("Arecanut", "Black Pepper", "Ginger", "Potato", "Paddy", "Onion"),
                    Map.of("Rabi", List.of("Potato", "Black Pepper", "Arecanut", "Cabbage", "Carrot"),
                            "Kharif", List.of("Paddy", "Ginger", "Maize", "Arecanut", "Green Chilli"),
                            "Zaid (Summer)", List.of("Vegetables", "Banana", "Pepper", "Ginger"))),
            new DistrictProfile("Chitradurga", 14.2251, 76.3980, "Central Dry Zone", "Red & medium black",
                    List.of("Groundnut", "Onion", "Maize", "Pomegranate", "Ragi", "Arecanut"),
                    Map.of("Rabi", List.of("Onion", "Bengal Gram", "Sunflower", "Groundnut", "Tomato"),
                            "Kharif", List.of("Groundnut", "Maize", "Ragi", "Red Gram", "Cotton"),
                            "Zaid (Summer)", List.of("Groundnut", "Onion", "Pomegranate", "Watermelon"))),
            new DistrictProfile("Dakshina Kannada", 12.9141, 74.8560, "Coastal Zone", "Lateritic coastal soil",
                    List.of("Arecanut", "Coconut", "Black Pepper", "Cashew", "Paddy", "Banana"),
                    Map.of("Rabi", List.of("Arecanut", "Coconut", "Black Pepper", "Cashewnuts", "Cucumber"),
                            "Kharif", List.of("Paddy", "Arecanut", "Ginger", "Banana", "Pepper"),
                            "Zaid (Summer)", List.of("Cucumber", "Cowpea", "Bottle Gourd", "Cashew"))),
            new DistrictProfile("Davangere", 14.4644, 75.9218, "Central Dry Zone", "Red & black loam",
                    List.of("Maize", "Paddy", "Arecanut", "Sugarcane", "Tomato", "Cotton"),
                    Map.of("Rabi", List.of("Maize", "Tomato", "Onion", "Groundnut", "Sunflower"),
                            "Kharif", List.of("Paddy", "Maize", "Cotton", "Arecanut", "Red Gram"),
                            "Zaid (Summer)", List.of("Paddy", "Groundnut", "Tomato", "Watermelon"))),
            new DistrictProfile("Dharwad", 15.4589, 75.0078, "Northern Transition Zone", "Deep black & red",
                    List.of("Cotton", "Soybean", "Onion", "Wheat", "Chilli", "Bengal Gram"),
                    Map.of("Rabi", List.of("Wheat", "Bengal Gram", "Onion", "Sorghum", "Sunflower"),
                            "Kharif", List.of("Soybean", "Cotton", "Groundnut", "Maize", "Red Chilli"),
                            "Zaid (Summer)", List.of("Groundnut", "Onion", "Tomato", "Green Chilli"))),
            new DistrictProfile("Gadag", 15.4315, 75.6355, "Northern Dry Zone", "Medium-deep black",
                    List.of("Onion", "Green Chilli", "Cotton", "Wheat", "Bengal Gram", "Groundnut"),
                    Map.of("Rabi", List.of("Onion", "Bengal Gram", "Wheat", "Sorghum", "Green Chilli"),
                            "Kharif", List.of("Cotton", "Groundnut", "Green Gram", "Maize", "Onion"),
                            "Zaid (Summer)", List.of("Groundnut", "Onion", "Sunflower", "Sesame"))),
            new DistrictProfile("Hassan", 13.0072, 76.0962, "Southern Transition Zone", "Red sandy loam",
                    List.of("Potato", "Ginger", "Maize", "Tomato", "Paddy", "Ragi"),
                    Map.of("Rabi", List.of("Potato", "Tomato", "Beans", "Cabbage", "Carrot"),
                            "Kharif", List.of("Potato", "Ginger", "Maize", "Ragi", "Paddy"),
                            "Zaid (Summer)", List.of("Tomato", "Cucumber", "Beans", "Banana"))),
            new DistrictProfile("Haveri", 14.7951, 75.3991, "Northern Transition Zone", "Red & black soils",
                    List.of("Red Chilli", "Maize", "Cotton", "Onion", "Groundnut", "Soybean"),
                    Map.of("Rabi", List.of("Green Chilli", "Onion", "Bengal Gram", "Sorghum", "Wheat"),
                            "Kharif", List.of("Red Chilli", "Maize", "Cotton", "Soybean", "Groundnut"),
                            "Zaid (Summer)", List.of("Groundnut", "Tomato", "Cucumber", "Maize"))),
            new DistrictProfile("Kalaburagi", 17.3297, 76.8343, "North Eastern Dry Zone", "Deep black soil",
                    List.of("Red Gram", "Bengal Gram", "Soybean", "Wheat", "Sorghum", "Sugarcane"),
                    Map.of("Rabi", List.of("Bengal Gram", "Sorghum", "Wheat", "Safflower", "Onion"),
                            "Kharif", List.of("Red Gram", "Green Gram", "Soybean", "Cotton", "Black Gram"),
                            "Zaid (Summer)", List.of("Groundnut", "Watermelon", "Sesame", "Green Gram"))),
            new DistrictProfile("Kodagu", 12.4244, 75.7382, "Hilly (Malnad) Zone", "Forest humus loam",
                    List.of("Black Pepper", "Ginger", "Paddy", "Banana", "Cardamom", "Orange"),
                    Map.of("Rabi", List.of("Black Pepper", "Ginger", "Banana", "Beans", "Vegetables"),
                            "Kharif", List.of("Paddy", "Ginger", "Black Pepper", "Banana", "Turmeric"),
                            "Zaid (Summer)", List.of("Cucumber", "Vegetables", "Banana", "Pepper"))),
            new DistrictProfile("Kolar", 13.1367, 78.1292, "Eastern Dry Zone", "Red sandy loam",
                    List.of("Tomato", "Potato", "Mango", "Carrot", "Groundnut", "Beans"),
                    Map.of("Rabi", List.of("Tomato", "Carrot", "Potato", "Cabbage", "Cauliflower"),
                            "Kharif", List.of("Tomato", "Groundnut", "Ragi", "Beans", "Green Chilli"),
                            "Zaid (Summer)", List.of("Tomato", "Mango", "Watermelon", "Cucumber"))),
            new DistrictProfile("Koppal", 15.3547, 76.1548, "Northern Dry Zone", "Black & red soils",
                    List.of("Paddy", "Cotton", "Maize", "Groundnut", "Bengal Gram", "Onion"),
                    Map.of("Rabi", List.of("Bengal Gram", "Sunflower", "Sorghum", "Onion", "Green Chilli"),
                            "Kharif", List.of("Paddy", "Cotton", "Maize", "Red Gram", "Groundnut"),
                            "Zaid (Summer)", List.of("Paddy", "Groundnut", "Watermelon", "Sesame"))),
            new DistrictProfile("Mandya", 12.5218, 76.8951, "Southern Dry Zone", "Red loam (irrigated)",
                    List.of("Sugarcane", "Paddy", "Ragi", "Coconut", "Banana", "Tomato"),
                    Map.of("Rabi", List.of("Paddy", "Ragi", "Tomato", "Beans", "Onion"),
                            "Kharif", List.of("Sugarcane", "Paddy", "Ragi", "Banana", "Maize"),
                            "Zaid (Summer)", List.of("Paddy", "Watermelon", "Cucumber", "Tomato"))),
            new DistrictProfile("Mysuru", 12.2958, 76.6394, "Southern Transition Zone", "Red sandy loam",
                    List.of("Banana", "Paddy", "Turmeric", "Cotton", "Ragi", "Red Onion"),
                    Map.of("Rabi", List.of("Red Onion", "Tomato", "Turmeric", "Bengal Gram", "Beans"),
                            "Kharif", List.of("Banana", "Cotton", "Paddy", "Ragi", "Maize"),
                            "Zaid (Summer)", List.of("Watermelon", "Cucumber", "Tomato", "Banana"))),
            new DistrictProfile("Raichur", 16.2120, 77.3439, "North Eastern Dry Zone", "Deep black (irrigated)",
                    List.of("Paddy", "Cotton", "Red Gram", "Groundnut", "Green Chilli", "Bengal Gram"),
                    Map.of("Rabi", List.of("Bengal Gram", "Sorghum", "Sunflower", "Green Chilli", "Wheat"),
                            "Kharif", List.of("Paddy", "Cotton", "Red Gram", "Groundnut", "Maize"),
                            "Zaid (Summer)", List.of("Paddy", "Groundnut", "Sesame", "Watermelon"))),
            new DistrictProfile("Ramanagara", 12.7159, 77.2814, "Eastern Dry Zone", "Red gravelly loam",
                    List.of("Mango", "Ragi", "Coconut", "Tomato", "Banana", "Groundnut"),
                    Map.of("Rabi", List.of("Tomato", "Beans", "Ragi", "Drumstick", "Brinjal"),
                            "Kharif", List.of("Ragi", "Red Gram", "Tomato", "Groundnut", "Banana"),
                            "Zaid (Summer)", List.of("Mango", "Tomato", "Cucumber", "Watermelon"))),
            new DistrictProfile("Shivamogga", 13.9299, 75.5681, "Southern Transition / Malnad", "Red laterite & loam",
                    List.of("Arecanut", "Paddy", "Ginger", "Maize", "Banana", "Black Pepper"),
                    Map.of("Rabi", List.of("Arecanut", "Ginger", "Banana", "Tomato", "Maize"),
                            "Kharif", List.of("Paddy", "Maize", "Ginger", "Arecanut", "Green Chilli"),
                            "Zaid (Summer)", List.of("Vegetables", "Banana", "Cucumber", "Paddy"))),
            new DistrictProfile("Tumakuru", 13.3379, 77.1173, "Central Dry Zone", "Red sandy loam",
                    List.of("Coconut", "Ragi", "Groundnut", "Arecanut", "Tomato", "Red Gram"),
                    Map.of("Rabi", List.of("Ragi", "Tomato", "Onion", "Bengal Gram", "Beans"),
                            "Kharif", List.of("Groundnut", "Ragi", "Red Gram", "Maize", "Green Chilli"),
                            "Zaid (Summer)", List.of("Groundnut", "Watermelon", "Tomato", "Cucumber"))),
            new DistrictProfile("Udupi", 13.3409, 74.7421, "Coastal Zone", "Coastal laterite soil",
                    List.of("Paddy", "Coconut", "Arecanut", "Cashew", "Black Pepper", "Cucumber"),
                    Map.of("Rabi", List.of("Cucumber", "Cowpea", "Arecanut", "Coconut", "Black Pepper"),
                            "Kharif", List.of("Paddy", "Arecanut", "Ginger", "Banana", "Bottle Gourd"),
                            "Zaid (Summer)", List.of("Cucumber", "Watermelon", "Cowpea", "Cashewnuts"))),
            new DistrictProfile("Uttara Kannada", 14.7937, 74.6869, "Coastal / Malnad Zone", "Lateritic forest soil",
                    List.of("Arecanut", "Black Pepper", "Paddy", "Banana", "Cashew", "Sugarcane"),
                    Map.of("Rabi", List.of("Arecanut", "Black Pepper", "Cashewnuts", "Banana", "Cucumber"),
                            "Kharif", List.of("Paddy", "Sugarcane", "Maize", "Ginger", "Arecanut"),
                            "Zaid (Summer)", List.of("Cucumber", "Banana", "Groundnut", "Vegetables"))),
            new DistrictProfile("Vijayanagara", 15.2689, 76.3909, "Northern Dry Zone", "Red & black soils",
                    List.of("Banana", "Paddy", "Sugarcane", "Cotton", "Maize", "Groundnut"),
                    Map.of("Rabi", List.of("Onion", "Bengal Gram", "Sunflower", "Tomato", "Sorghum"),
                            "Kharif", List.of("Banana", "Paddy", "Cotton", "Sugarcane", "Maize"),
                            "Zaid (Summer)", List.of("Watermelon", "Groundnut", "Banana", "Cucumber"))),
            new DistrictProfile("Vijayapura", 16.8302, 75.7100, "Northern Dry Zone", "Shallow-deep black soil",
                    List.of("Grapes", "Pomegranate", "Onion", "Wheat", "Bengal Gram", "Sorghum"),
                    Map.of("Rabi", List.of("Wheat", "Bengal Gram", "Sorghum", "Onion", "Sunflower"),
                            "Kharif", List.of("Red Gram", "Maize", "Cotton", "Groundnut", "Green Gram"),
                            "Zaid (Summer)", List.of("Grapes", "Pomegranate", "Onion", "Watermelon"))),
            new DistrictProfile("Yadgir", 16.7700, 77.1376, "North Eastern Dry Zone", "Medium-deep black soil",
                    List.of("Red Gram", "Cotton", "Paddy", "Green Gram", "Groundnut", "Bengal Gram"),
                    Map.of("Rabi", List.of("Bengal Gram", "Sorghum", "Wheat", "Sunflower", "Onion"),
                            "Kharif", List.of("Red Gram", "Cotton", "Paddy", "Green Gram", "Groundnut"),
                            "Zaid (Summer)", List.of("Groundnut", "Paddy", "Sesame", "Watermelon")))
    );

    private static final Map<String, DistrictProfile> BY_NAME = new LinkedHashMap<>();

    static {
        for (DistrictProfile d : ALL_DISTRICTS) {
            BY_NAME.put(d.name().toLowerCase(Locale.ROOT), d);
        }
        BY_NAME.put("hubballi / dharwad", BY_NAME.get("dharwad"));
        BY_NAME.put("hubballi", BY_NAME.get("dharwad"));
        BY_NAME.put("bengaluru", BY_NAME.get("bengaluru urban"));
        BY_NAME.put("mangaluru", BY_NAME.get("dakshina kannada"));
        BY_NAME.put("belgaum", BY_NAME.get("belagavi"));
        BY_NAME.put("mysore", BY_NAME.get("mysuru"));
        BY_NAME.put("bellary", BY_NAME.get("ballari"));
        BY_NAME.put("bijapur", BY_NAME.get("vijayapura"));
        BY_NAME.put("gulbarga", BY_NAME.get("kalaburagi"));
        BY_NAME.put("shimoga", BY_NAME.get("shivamogga"));
        BY_NAME.put("tumkur", BY_NAME.get("tumakuru"));
    }

    private KarnatakaAgroProfile() {}

    public static DistrictProfile resolve(String districtName) {
        if (districtName == null || districtName.isBlank()) return BY_NAME.get("kolar");
        return BY_NAME.getOrDefault(districtName.trim().toLowerCase(Locale.ROOT), BY_NAME.get("kolar"));
    }

    public static List<String> allDistrictNames() {
        return ALL_DISTRICTS.stream().map(DistrictProfile::name).toList();
    }
}
