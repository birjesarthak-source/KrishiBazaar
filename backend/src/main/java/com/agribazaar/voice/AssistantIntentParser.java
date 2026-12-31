package com.agribazaar.voice;

import java.text.Normalizer;
import java.util.*;
import java.util.regex.Pattern;

/**
 * Deterministic multilingual intent parser for English (en-IN), Hindi (hi-IN),
 * Kannada (kn-IN), and code-mixed queries.
 */
public final class AssistantIntentParser {

    public record ParsedIntent(
            String action,
            String crop,
            String state,
            String field,
            String value,
            String requiredRole,
            String navigateTo
    ) {
        public static ParsedIntent simple(String action) {
            return new ParsedIntent(action, null, null, null, null, null, null);
        }

        public static ParsedIntent navigate(String path, String requiredRole) {
            return new ParsedIntent(
                    requiredRole != null ? "NAVIGATE_ROLE" : "NAVIGATE",
                    null, null, null, null, requiredRole, path
            );
        }
    }

    private static final List<String> KNOWN_STATES = List.of(
            "andhra pradesh", "assam", "bihar", "chhattisgarh", "gujarat", "haryana",
            "himachal pradesh", "jharkhand", "karnataka", "kerala", "madhya pradesh",
            "maharashtra", "odisha", "punjab", "rajasthan", "tamil nadu", "telangana",
            "uttar pradesh", "uttarakhand", "west bengal"
    );

    private static final Map<String, String> MULTILINGUAL_TERMS = new LinkedHashMap<>();

    static {
        // Hindi crops (Devanagari)
        MULTILINGUAL_TERMS.put("टमाटर", "tomato");
        MULTILINGUAL_TERMS.put("टमाटो", "tomato");
        MULTILINGUAL_TERMS.put("प्याज", "onion");
        MULTILINGUAL_TERMS.put("प्याज़", "onion");
        MULTILINGUAL_TERMS.put("आलू", "potato");
        MULTILINGUAL_TERMS.put("गेहूं", "wheat");
        MULTILINGUAL_TERMS.put("गेहूँ", "wheat");
        MULTILINGUAL_TERMS.put("चावल", "rice");
        MULTILINGUAL_TERMS.put("धान", "rice");
        MULTILINGUAL_TERMS.put("बासमती", "basmati rice");
        MULTILINGUAL_TERMS.put("मक्का", "maize");
        MULTILINGUAL_TERMS.put("गन्ना", "sugarcane");
        MULTILINGUAL_TERMS.put("कपास", "cotton");
        MULTILINGUAL_TERMS.put("केला", "banana");
        MULTILINGUAL_TERMS.put("आम", "mango");
        MULTILINGUAL_TERMS.put("मूंगफली", "groundnut");
        MULTILINGUAL_TERMS.put("सरसों", "mustard");
        MULTILINGUAL_TERMS.put("हल्दी", "turmeric");
        MULTILINGUAL_TERMS.put("सोयाबीन", "soybean");
        MULTILINGUAL_TERMS.put("मिर्च", "chilli");
        MULTILINGUAL_TERMS.put("लहसुन", "garlic");
        MULTILINGUAL_TERMS.put("अदरक", "ginger");

        // Kannada crops
        MULTILINGUAL_TERMS.put("ಟೊಮೆಟೊ", "tomato");
        MULTILINGUAL_TERMS.put("ಟೊಮೇಟೊ", "tomato");
        MULTILINGUAL_TERMS.put("ಈರುಳ್ಳಿ", "onion");
        MULTILINGUAL_TERMS.put("ಆಲೂಗಡ್ಡೆ", "potato");
        MULTILINGUAL_TERMS.put("ಗೋಧಿ", "wheat");
        MULTILINGUAL_TERMS.put("ಅಕ್ಕಿ", "rice");
        MULTILINGUAL_TERMS.put("ಭತ್ತ", "rice");
        MULTILINGUAL_TERMS.put("ಬಾಸ್ಮತಿ", "basmati rice");
        MULTILINGUAL_TERMS.put("ಮೆಕ್ಕೆಜೋಳ", "maize");
        MULTILINGUAL_TERMS.put("ಜೋಳ", "maize");
        MULTILINGUAL_TERMS.put("ಕಬ್ಬು", "sugarcane");
        MULTILINGUAL_TERMS.put("ಹತ್ತಿ", "cotton");
        MULTILINGUAL_TERMS.put("ಬಾಳೆಹಣ್ಣು", "banana");
        MULTILINGUAL_TERMS.put("ಮಾವಿನಹಣ್ಣು", "mango");
        MULTILINGUAL_TERMS.put("ಮಾವು", "mango");
        MULTILINGUAL_TERMS.put("ಶೇಂಗಾ", "groundnut");
        MULTILINGUAL_TERMS.put("ಕಡಲೆಕಾಯಿ", "groundnut");
        MULTILINGUAL_TERMS.put("ಸಾಸಿವೆ", "mustard");
        MULTILINGUAL_TERMS.put("ಅರಿಶಿನ", "turmeric");
        MULTILINGUAL_TERMS.put("ಸೋಯಾಬೀನ್", "soybean");
        MULTILINGUAL_TERMS.put("ಸೋಯಾ", "soybean");
        MULTILINGUAL_TERMS.put("ಮೆಣಸಿನಕಾಯಿ", "chilli");
        MULTILINGUAL_TERMS.put("ಬೆಳ್ಳುಳ್ಳಿ", "garlic");
        MULTILINGUAL_TERMS.put("ಶುಂಠಿ", "ginger");

        // Hindi intents & phrases
        MULTILINGUAL_TERMS.put("बाज़ार", "marketplace");
        MULTILINGUAL_TERMS.put("बाजार", "marketplace");
        MULTILINGUAL_TERMS.put("मंडी", "marketplace");
        MULTILINGUAL_TERMS.put("मूल्य", "price");
        MULTILINGUAL_TERMS.put("दाम", "price");
        MULTILINGUAL_TERMS.put("भाव", "price");
        MULTILINGUAL_TERMS.put("कीमत", "price");
        MULTILINGUAL_TERMS.put("रेट", "price");
        MULTILINGUAL_TERMS.put("विश्लेषण", "analytics");
        MULTILINGUAL_TERMS.put("मांग", "demand");
        MULTILINGUAL_TERMS.put("माँग", "demand");
        MULTILINGUAL_TERMS.put("दिखाओ", "show");
        MULTILINGUAL_TERMS.put("दिखाएं", "show");
        MULTILINGUAL_TERMS.put("दिखाइए", "show");
        MULTILINGUAL_TERMS.put("बताओ", " ");
        MULTILINGUAL_TERMS.put("बताएं", " ");
        MULTILINGUAL_TERMS.put("बताइए", " ");
        MULTILINGUAL_TERMS.put("कितना", " ");
        MULTILINGUAL_TERMS.put("कितनी", " ");
        MULTILINGUAL_TERMS.put("खोलो", "open");
        MULTILINGUAL_TERMS.put("खोलिए", "open");
        MULTILINGUAL_TERMS.put("खोजो", "search");
        MULTILINGUAL_TERMS.put("खोज", "search");
        MULTILINGUAL_TERMS.put("किसान", "farmer");
        MULTILINGUAL_TERMS.put("ग्राहक", "customer");
        MULTILINGUAL_TERMS.put("डैशबोर्ड", "dashboard");
        MULTILINGUAL_TERMS.put("पंजीकरण", "registration");
        MULTILINGUAL_TERMS.put("नौंदणी", "registration");
        MULTILINGUAL_TERMS.put("नॉंदणी", "registration");
        MULTILINGUAL_TERMS.put("मदद", "help");
        MULTILINGUAL_TERMS.put("सहायता", "help");
        MULTILINGUAL_TERMS.put("लॉगिन", "login");
        MULTILINGUAL_TERMS.put("होम", "home");
        MULTILINGUAL_TERMS.put("ऑर्डर", "orders");
        MULTILINGUAL_TERMS.put("पूछताछ", "enquiries");
        MULTILINGUAL_TERMS.put("सबसे ज्यादा", "highest");
        MULTILINGUAL_TERMS.put("अधिक", "highest");
        MULTILINGUAL_TERMS.put("फसल जोड़ो", "add crop");
        MULTILINGUAL_TERMS.put("फसल जोड़ें", "add crop");
        MULTILINGUAL_TERMS.put("मेरी फसलें", "my crops");
        MULTILINGUAL_TERMS.put("कर्नाटक", "in karnataka");
        MULTILINGUAL_TERMS.put("महाराष्ट्र", "in maharashtra");
        MULTILINGUAL_TERMS.put("पंजाब", "in punjab");
        MULTILINGUAL_TERMS.put("गुजरात", "in gujarat");
        MULTILINGUAL_TERMS.put("तमिलनाडु", "in tamil nadu");

        // Kannada intents & phrases
        MULTILINGUAL_TERMS.put("ಮಾರುಕಟ್ಟೆ", "marketplace");
        MULTILINGUAL_TERMS.put("ಬಜಾರ್", "marketplace");
        MULTILINGUAL_TERMS.put("ಬೆಲೆ", "price");
        MULTILINGUAL_TERMS.put("ದರ", "price");
        MULTILINGUAL_TERMS.put("ಇಂದಿನ", "today");
        MULTILINGUAL_TERMS.put("ಎಷ್ಟು", " ");
        MULTILINGUAL_TERMS.put("ಹೇಳಿ", " ");
        MULTILINGUAL_TERMS.put("ವಿಶ್ಲೇಷಣೆ", "analytics");
        MULTILINGUAL_TERMS.put("ಬೇಡಿಕೆ", "demand");
        MULTILINGUAL_TERMS.put("ತೋರಿಸಿ", "show");
        MULTILINGUAL_TERMS.put("ತೆರೆಯಿರಿ", "open");
        MULTILINGUAL_TERMS.put("ಹುಡುಕಿ", "search");
        MULTILINGUAL_TERMS.put("ಹುಡುಕು", "search");
        MULTILINGUAL_TERMS.put("ರೈತ", "farmer");
        MULTILINGUAL_TERMS.put("ಗ್ರಾಹಕ", "customer");
        MULTILINGUAL_TERMS.put("ಡ್ಯಾಶ್‌ಬೋರ್ಡ್", "dashboard");
        MULTILINGUAL_TERMS.put("ಡ್ಯಾಶ್ಬೋರ್ಡ್", "dashboard");
        MULTILINGUAL_TERMS.put("ನೋಂದಣಿ", "registration");
        MULTILINGUAL_TERMS.put("ಸಹಾಯ", "help");
        MULTILINGUAL_TERMS.put("ಲಾಗಿನ್", "login");
        MULTILINGUAL_TERMS.put("ಮುಖಪುಟ", "home");
        MULTILINGUAL_TERMS.put("ಮನೆ", "home");
        MULTILINGUAL_TERMS.put("ಆರ್ಡರ್", "orders");
        MULTILINGUAL_TERMS.put("ವಿಚಾರಣೆ", "enquiries");
        MULTILINGUAL_TERMS.put("ಅತಿ ಹೆಚ್ಚು", "highest");
        MULTILINGUAL_TERMS.put("ಹೆಚ್ಚು", "highest");
        MULTILINGUAL_TERMS.put("ಬೆಳೆ ಸೇರಿಸಿ", "add crop");
        MULTILINGUAL_TERMS.put("ನನ್ನ ಬೆಳೆಗಳು", "my crops");
        MULTILINGUAL_TERMS.put("ಕರ್ನಾಟಕ", "in karnataka");
        MULTILINGUAL_TERMS.put("ಮಹಾರಾಷ್ಟ್ರ", "in maharashtra");
        MULTILINGUAL_TERMS.put("ಪಂಜಾಬ್", "in punjab");
        MULTILINGUAL_TERMS.put("ಗುಜರಾತ್", "in gujarat");
        MULTILINGUAL_TERMS.put("ತಮಿಳುನಾಡು", "in tamil nadu");
    }

    private static final Map<String, List<String>> CROP_SYNONYMS = new LinkedHashMap<>();

    static {
        CROP_SYNONYMS.put("tomato", List.of("tomato", "tomatoes", "tamatar", "tamato", "tometo", "tomaato"));
        CROP_SYNONYMS.put("red onion", List.of("red onion", "red onions"));
        CROP_SYNONYMS.put("onion", List.of("onion", "onions", "pyaz", "pyaaz", "kanda"));
        CROP_SYNONYMS.put("potato", List.of("potato", "potatoes", "aloo", "aaloo", "batata"));
        CROP_SYNONYMS.put("basmati rice", List.of("basmati rice", "basmati"));
        CROP_SYNONYMS.put("rice", List.of("rice", "riice", "chawal", "chaaval", "paddy", "bhat", "akki"));
        CROP_SYNONYMS.put("wheat", List.of("wheat", "gehu", "gehun", "godhi"));
        CROP_SYNONYMS.put("alphonso mango", List.of("alphonso mango", "alphonso"));
        CROP_SYNONYMS.put("mango", List.of("mango", "mangoes", "aam", "mavu"));
        CROP_SYNONYMS.put("groundnut", List.of("groundnut", "groundnuts", "peanut", "peanuts", "mungfali", "shenga"));
        CROP_SYNONYMS.put("mustard", List.of("mustard", "sarson", "sasuve"));
        CROP_SYNONYMS.put("turmeric", List.of("turmeric", "haldi", "arishina"));
        CROP_SYNONYMS.put("soybean", List.of("soybean", "soyabean", "soya"));
        CROP_SYNONYMS.put("cotton", List.of("cotton", "kapas", "hatti"));
        CROP_SYNONYMS.put("maize", List.of("maize", "corn", "makka", "jola"));
        CROP_SYNONYMS.put("ragi", List.of("ragi", "finger millet", "nachni"));
        CROP_SYNONYMS.put("jowar", List.of("jowar", "sorghum", "jola"));
        CROP_SYNONYMS.put("toor dal", List.of("toor dal", "toor", "tur dal", "arhar", "togari"));
        CROP_SYNONYMS.put("bengal gram", List.of("bengal gram", "chana", "kadale"));
        CROP_SYNONYMS.put("sunflower", List.of("sunflower", "surajmukhi", "suryakanthi"));
        CROP_SYNONYMS.put("coconut", List.of("coconut", "tender coconut", "nariyal", "thenginakayi"));
        CROP_SYNONYMS.put("arecanut", List.of("arecanut", "betelnut", "supari", "adike"));
        CROP_SYNONYMS.put("banana", List.of("banana", "bananas", "kela", "bale"));
        CROP_SYNONYMS.put("grapes", List.of("grape", "grapes", "angoor", "drakshi"));
        CROP_SYNONYMS.put("chilli", List.of("chilli", "chili", "chillies", "mirch", "mirchi"));
        CROP_SYNONYMS.put("garlic", List.of("garlic", "lahsun", "bellulli"));
        CROP_SYNONYMS.put("ginger", List.of("ginger", "adrak", "shunti"));
        CROP_SYNONYMS.put("carrot", List.of("carrot", "carrots", "gajar"));
        CROP_SYNONYMS.put("radish", List.of("radish", "raddish", "mooli", "mulangi"));
        CROP_SYNONYMS.put("cabbage", List.of("cabbage", "patta gobhi", "kosu"));
        CROP_SYNONYMS.put("brinjal", List.of("brinjal", "eggplant", "baingan", "badanekayi"));
        CROP_SYNONYMS.put("sugarcane", List.of("sugarcane", "ganna", "kabbu"));
    }

    private AssistantIntentParser() {}

    public static ParsedIntent parse(String rawMessage) {
        String raw = rawMessage == null ? "" : rawMessage.trim();
        if (raw.isEmpty()) {
            return ParsedIntent.simple("UNKNOWN");
        }

        String normalized = normalize(raw);

        if (normalized.matches("^(hi|hello|hey|namaste|namaskara|help|what can you do).*")
                && !normalized.contains("register") && !normalized.contains("registration")) {
            return ParsedIntent.simple("HELP");
        }

        if (normalized.contains("registration") || normalized.contains("register")
                || normalized.contains("signup") || normalized.contains("sign up")
                || normalized.contains("create account") || normalized.contains("new account")
                || normalized.contains("join") || normalized.contains("enroll")) {
            if (normalized.contains("help") || normalized.contains("how") || normalized.contains("guide")
                    || normalized.contains("sahaya")) {
                String role = normalized.contains("farmer") ? "FARMER"
                        : normalized.contains("customer") ? "CUSTOMER" : null;
                return new ParsedIntent("REGISTRATION_HELP", null, null, null, null, role, null);
            }
            if (normalized.contains("farmer")) {
                return ParsedIntent.navigate("/register/farmer", null);
            }
            if (normalized.contains("customer") || normalized.contains("buyer")) {
                return ParsedIntent.navigate("/register/customer", null);
            }
            return new ParsedIntent("REGISTRATION_HELP", null, null, null, null, null, null);
        }

        // Natural speech patterns for filling form fields during registration / sign-in
        if (normalized.startsWith("fill ") || normalized.startsWith("set ") || normalized.startsWith("enter ")
                || normalized.startsWith("my name is ") || normalized.startsWith("i am ")
                || normalized.startsWith("my email is ") || normalized.startsWith("email is ")
                || normalized.startsWith("my mobile is ") || normalized.startsWith("mobile is ") || normalized.startsWith("phone is ")
                || normalized.startsWith("my district is ") || normalized.startsWith("district is ")
                || normalized.startsWith("my village is ") || normalized.startsWith("village is ")
                || normalized.startsWith("my address is ") || normalized.startsWith("address is ")
                || normalized.startsWith("my state is ") || normalized.startsWith("state is ")) {
            String[] tokens = raw.split("\\s+", 3);
            if (normalized.startsWith("my name is ") || normalized.startsWith("i am ")) {
                String val = raw.replaceFirst("(?i)^(my name is|i am)\\s+", "").trim();
                if (!val.isEmpty()) return new ParsedIntent("FILL_FIELD", null, null, "name", val, null, null);
            } else if (normalized.startsWith("my email is ") || normalized.startsWith("email is ")) {
                String val = raw.replaceFirst("(?i)^(my )?email is\\s+", "").trim();
                if (!val.isEmpty()) return new ParsedIntent("FILL_FIELD", null, null, "email", val, null, null);
            } else if (normalized.startsWith("my mobile is ") || normalized.startsWith("mobile is ") || normalized.startsWith("phone is ")) {
                String val = raw.replaceFirst("(?i)^(my )?(mobile|phone) is\\s+", "").trim();
                if (!val.isEmpty()) return new ParsedIntent("FILL_FIELD", null, null, "mobile", val, null, null);
            } else if (normalized.startsWith("my district is ") || normalized.startsWith("district is ")) {
                String val = raw.replaceFirst("(?i)^(my )?district is\\s+", "").trim();
                if (!val.isEmpty()) return new ParsedIntent("FILL_FIELD", null, null, "district", val, null, null);
            } else if (normalized.startsWith("my village is ") || normalized.startsWith("village is ")) {
                String val = raw.replaceFirst("(?i)^(my )?village is\\s+", "").trim();
                if (!val.isEmpty()) return new ParsedIntent("FILL_FIELD", null, null, "village", val, null, null);
            } else if (normalized.startsWith("my address is ") || normalized.startsWith("address is ")) {
                String val = raw.replaceFirst("(?i)^(my )?address is\\s+", "").trim();
                if (!val.isEmpty()) return new ParsedIntent("FILL_FIELD", null, null, "address", val, null, null);
            } else if (normalized.startsWith("my state is ") || normalized.startsWith("state is ")) {
                String val = raw.replaceFirst("(?i)^(my )?state is\\s+", "").trim();
                if (!val.isEmpty()) return new ParsedIntent("FILL_FIELD", null, null, "state", val, null, null);
            } else if (tokens.length >= 3) {
                String candidateField = tokens[1].toLowerCase(Locale.ROOT);
                Set<String> allowed = Set.of("name", "state", "district", "village", "mobile", "phone", "email", "address");
                if (allowed.contains(candidateField)) {
                    String mappedField = "phone".equals(candidateField) ? "mobile" : candidateField;
                    String val = tokens[2].replaceFirst("^(?i)(as|to)\\s+", "").trim();
                    if (!val.isEmpty()) {
                        return new ParsedIntent("FILL_FIELD", null, null, mappedField, val, null, null);
                    }
                }
            }
        }

        if ((normalized.contains("highest") || normalized.contains("top") || normalized.contains("most"))
                && (normalized.contains("demand") || normalized.contains("enquir") || normalized.contains("request"))) {
            return ParsedIntent.simple("ANALYTICS_TOP_DEMAND");
        }
        if (normalized.contains("demand") || normalized.contains("crop demand")) {
            return new ParsedIntent("ANALYTICS_DEMAND", null, null, null, null, null, "/analytics?tab=demand");
        }
        if (normalized.contains("supply") || normalized.contains("available crops") || normalized.contains("list crops")) {
            return new ParsedIntent("SHOW_SUPPLY", null, null, null, null, null, "/analytics");
        }
        if (normalized.contains("weather") || normalized.contains("rain") || normalized.contains("forecast")
                || normalized.contains("monsoon") || normalized.contains("temperature")) {
            return ParsedIntent.navigate("/analytics?tab=weather", null);
        }
        if (normalized.contains("analytics") || normalized.contains("market trend") || normalized.contains("trend")
                || normalized.contains("insights") || normalized.contains("chart") || normalized.contains("what to grow")) {
            return ParsedIntent.navigate("/analytics", null);
        }

        if (containsPriceKeyword(normalized)) {
            String crop = detectCrop(normalized);
            if (crop == null) {
                String stripped = normalized
                        .replaceAll("\\b(show|today|todays|today's|what|is|the|me|please|tell|give|current|latest|mandi|market|price|rate|cost|bhav|dam|dham|keemat|in|of|for)\\b", " ")
                        .replaceAll("\\s+", " ")
                        .trim();
                if (!stripped.isEmpty() && stripped.length() <= 40) {
                    crop = stripped;
                }
            }
            if (crop != null && !crop.isBlank()) {
                String state = detectState(normalized);
                return new ParsedIntent("SHOW_MARKET_PRICE", crop, state, null, null, null, null);
            }
        }

        if (normalized.contains("farmer dashboard") || normalized.contains("my crops") || normalized.contains("farmer studio")) {
            return ParsedIntent.navigate("/farmer/dashboard", "FARMER");
        }
        if (normalized.contains("manage crop") || normalized.contains("edit crop")) {
            return ParsedIntent.navigate("/farmer/manage-crops", "FARMER");
        }
        if (normalized.contains("add crop") || normalized.contains("upload crop") || normalized.contains("sell crop") || normalized.contains("list crop")) {
            return ParsedIntent.navigate("/farmer/add-crop", "FARMER");
        }
        if (normalized.contains("customer dashboard") || normalized.contains("my orders")
                || normalized.contains("my enquiries") || normalized.contains("saved crops") || normalized.contains("favourites")) {
            return ParsedIntent.navigate("/customer/dashboard", "CUSTOMER");
        }

        if (normalized.contains("marketplace") && !hasCropAndAction(normalized)) {
            return ParsedIntent.navigate("/marketplace", null);
        }
        if (normalized.contains("login") || normalized.contains("log in")
                || normalized.contains("sign in") || normalized.contains("signin")
                || normalized.contains("otp login") || normalized.contains("forgot password") || normalized.contains("reset password")) {
            return ParsedIntent.navigate("/login", null);
        }
        if (normalized.contains("home") || normalized.contains("about") || normalized.contains("contact")) {
            return ParsedIntent.navigate("/", null);
        }

        String crop = detectCrop(normalized);
        String state = detectState(normalized);
        if (crop != null || (state != null && (normalized.contains("show") || normalized.contains("find") || normalized.contains("search")))) {
            String path = buildMarketplacePath(crop, state);
            return new ParsedIntent("SEARCH_CROP", crop, state, null, null, null, path);
        }

        if (normalized.startsWith("show ") || normalized.startsWith("find ") || normalized.startsWith("search ")) {
            String query = normalized
                    .replaceFirst("^(show|find|search(?:\\s+for)?)\\s+", "")
                    .replaceAll("\\b(sellers|farmers|crops|crop|please|me)\\b", " ")
                    .replaceAll("\\s+", " ")
                    .trim();
            if (!query.isEmpty() && query.length() <= 40) {
                return new ParsedIntent("SEARCH_CROP", query, state, null, null, null, buildMarketplacePath(query, state));
            }
        }

        return ParsedIntent.simple("UNKNOWN");
    }

    private static String normalize(String raw) {
        String text = Normalizer.normalize(raw, Normalizer.Form.NFKC);
        for (Map.Entry<String, String> entry : MULTILINGUAL_TERMS.entrySet()) {
            text = text.replace(entry.getKey(), " " + entry.getValue() + " ");
        }
        return text
                .toLowerCase(Locale.ROOT)
                .replaceAll("[?.!,;:\"'()\\[\\]{}।|]", " ")
                .replaceAll("(^|\\s)(आज|का|की|के|क्या|है|हैं)(?=\\s|$)", " ")
                .replaceAll("\\b(bhav|bhaav|dam|dham|daam|keemat|kimat|rate|cost)\\b", "price")
                .replaceAll("\\b(dikhao|dikhawo|dikhaiye|batao|bataiye)\\b", "show")
                .replaceAll("\\b(kholo|kholiye)\\b", "open")
                .replaceAll("\\b(dhundo|dhundho|khojo)\\b", "search")
                .replaceAll("\\b(aaj|aj)\\b", "today")
                .replaceAll("\\b(ka|ki|ke|kya|hai|kitna|kitni)\\b", " ")
                .replaceAll("\\s+", " ")
                .trim();
    }

    private static boolean containsPriceKeyword(String normalized) {
        return normalized.contains("price") || normalized.contains("rates") || normalized.contains("cost");
    }

    private static String detectCrop(String normalized) {
        for (Map.Entry<String, List<String>> entry : CROP_SYNONYMS.entrySet()) {
            for (String synonym : entry.getValue()) {
                Pattern wordPattern = Pattern.compile("(?<![a-z])" + Pattern.quote(synonym) + "(?![a-z])");
                if (wordPattern.matcher(normalized).find()) {
                    return entry.getKey();
                }
            }
        }
        return null;
    }

    private static String detectState(String normalized) {
        for (String state : KNOWN_STATES) {
            Pattern wordPattern = Pattern.compile("(?<![a-z])" + Pattern.quote(state) + "(?![a-z])");
            if (wordPattern.matcher(normalized).find()) {
                return titleCase(state);
            }
        }
        return null;
    }

    private static boolean hasCropAndAction(String normalized) {
        return detectCrop(normalized) != null
                && (normalized.contains("show") || normalized.contains("find") || normalized.contains("search"));
    }

    private static String buildMarketplacePath(String crop, String state) {
        List<String> params = new ArrayList<>();
        if (crop != null && !crop.isBlank()) {
            params.add("query=" + crop.replace(" ", "%20"));
        }
        if (state != null && !state.isBlank()) {
            params.add("state=" + state.replace(" ", "%20"));
        }
        return params.isEmpty() ? "/marketplace" : "/marketplace?" + String.join("&", params);
    }

    private static String titleCase(String value) {
        String[] parts = value.split("\\s+");
        StringBuilder sb = new StringBuilder();
        for (int i = 0; i < parts.length; i++) {
            if (i > 0) sb.append(' ');
            if (!parts[i].isEmpty()) {
                sb.append(Character.toUpperCase(parts[i].charAt(0)))
                        .append(parts[i].substring(1));
            }
        }
        return sb.toString();
    }
}
