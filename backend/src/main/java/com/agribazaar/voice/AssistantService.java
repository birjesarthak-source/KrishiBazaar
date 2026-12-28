package com.agribazaar.voice;

import com.agribazaar.analytics.AnalyticsService;
import com.agribazaar.analytics.MarketPrice;
import com.agribazaar.analytics.MarketPriceRepository;
import com.agribazaar.config.AuthenticatedUser;
import com.agribazaar.crop.CropListing;
import com.agribazaar.crop.CropListingRepository;
import com.agribazaar.crop.CropService;
import com.agribazaar.crop.dto.CropDtos;
import com.agribazaar.voice.dto.AssistantDtos;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;

@Service
public class AssistantService {

    private static final String DEFAULT_LANG = "en-IN";
    private static final Set<String> SUPPORTED_LANGS = Set.of("en-IN", "hi-IN", "kn-IN");

    private static final Map<String, Map<String, String>> LOCALIZED_CROPS = Map.of(
            "hi-IN", Map.ofEntries(
                    Map.entry("tomato", "टमाटर"),
                    Map.entry("red onion", "लाल प्याज"),
                    Map.entry("onion", "प्याज"),
                    Map.entry("potato", "आलू"),
                    Map.entry("basmati rice", "बासमती चावल"),
                    Map.entry("rice", "चावल"),
                    Map.entry("wheat", "गेहूं"),
                    Map.entry("alphonso mango", "अल्फांसो आम"),
                    Map.entry("mango", "आम"),
                    Map.entry("groundnut", "मूंगफली"),
                    Map.entry("mustard", "सरसों"),
                    Map.entry("turmeric", "हल्दी"),
                    Map.entry("soybean", "सोयाबीन"),
                    Map.entry("cotton", "कपास"),
                    Map.entry("maize", "मक्का")
            ),
            "kn-IN", Map.ofEntries(
                    Map.entry("tomato", "ಟೊಮೆಟೊ"),
                    Map.entry("red onion", "ಕೆಂಪು ಈರುಳ್ಳಿ"),
                    Map.entry("onion", "ಈರುಳ್ಳಿ"),
                    Map.entry("potato", "ಆಲೂಗಡ್ಡೆ"),
                    Map.entry("basmati rice", "ಬಾಸ್ಮತಿ ಅಕ್ಕಿ"),
                    Map.entry("rice", "ಅಕ್ಕಿ"),
                    Map.entry("wheat", "ಗೋಧಿ"),
                    Map.entry("alphonso mango", "ಆಲ್ಫಾನ್ಸೋ ಮಾವು"),
                    Map.entry("mango", "ಮಾವಿನಹಣ್ಣು"),
                    Map.entry("groundnut", "ಶೇಂಗಾ"),
                    Map.entry("mustard", "ಸಾಸಿವೆ"),
                    Map.entry("turmeric", "ಅರಿಶಿನ"),
                    Map.entry("soybean", "ಸೋಯಾಬೀನ್"),
                    Map.entry("cotton", "ಹತ್ತಿ"),
                    Map.entry("maize", "ಮೆಕ್ಕೆಜೋಳ")
            )
    );

    private final CropListingRepository listingRepository;
    private final MarketPriceRepository marketPriceRepository;
    private final CropService cropService;
    private final AnalyticsService analyticsService;
    private final VoiceCommandLogRepository logRepository;
    private final AssistantConversationRepository conversationRepository;

    public AssistantService(
            CropListingRepository listingRepository,
            MarketPriceRepository marketPriceRepository,
            CropService cropService,
            AnalyticsService analyticsService,
            VoiceCommandLogRepository logRepository,
            AssistantConversationRepository conversationRepository
    ) {
        this.listingRepository = listingRepository;
        this.marketPriceRepository = marketPriceRepository;
        this.cropService = cropService;
        this.analyticsService = analyticsService;
        this.logRepository = logRepository;
        this.conversationRepository = conversationRepository;
    }

    public AssistantDtos.AssistantCommandResponse handleCommand(
            AuthenticatedUser user,
            AssistantDtos.AssistantCommandRequest request
    ) {
        String lang = normalizeLanguage(request.getLanguage());
        String message = request.getMessage().trim();
        String conversationId = (request.getConversationId() != null && !request.getConversationId().isBlank())
                ? request.getConversationId().trim()
                : UUID.randomUUID().toString();

        AssistantIntentParser.ParsedIntent intent = AssistantIntentParser.parse(message);

        String responseText;
        String action = intent.action();
        String navigateTo = intent.navigateTo();
        Map<String, Object> payload = new LinkedHashMap<>();
        boolean executed = true;

        switch (action) {
            case "SHOW_MARKET_PRICE" -> {
                PriceLookupResult result = lookupPriceData(intent.crop());
                payload.putAll(result.data());
                responseText = formatPriceResponse(lang, intent.crop(), result);
                if (!result.hasListings() && !result.hasMandi()) {
                    navigateTo = "/marketplace?query=" + intent.crop().replace(" ", "%20");
                }
            }
            case "SEARCH_CROP" -> {
                List<CropDtos.CropResponse> matches = cropService.searchCrops(
                        intent.crop(), null, intent.state(), null,
                        null, null, null, null, null, null, null, "recent"
                );
                payload.put("cropQuery", intent.crop());
                payload.put("state", intent.state());
                payload.put("matchCount", matches.size());
                payload.put("listings", matches.stream().limit(5).map(this::summarizeListing).toList());
                responseText = formatSearchResponse(lang, intent.crop(), intent.state(), matches.size());
            }
            case "ANALYTICS_TOP_DEMAND", "ANALYTICS_DEMAND" -> {
                Map<String, Object> demand = analyticsService.getDemandAnalytics();
                @SuppressWarnings("unchecked")
                List<Map<String, Object>> actualDemand = (List<Map<String, Object>>) demand.getOrDefault("actualDemand", List.of());
                navigateTo = "/analytics?tab=demand";
                if (!actualDemand.isEmpty()) {
                    Map<String, Object> top = actualDemand.stream()
                            .max(Comparator.comparingLong(r -> ((Number) r.getOrDefault("enquiryCount", 0L)).longValue()))
                            .orElse(actualDemand.get(0));
                    String topCrop = String.valueOf(top.getOrDefault("cropName", ""));
                    long enquiries = ((Number) top.getOrDefault("enquiryCount", 0L)).longValue();
                    long searches = ((Number) top.getOrDefault("searchCount", 0L)).longValue();
                    payload.put("topCrop", topCrop);
                    payload.put("enquiryCount", enquiries);
                    payload.put("searchCount", searches);
                    responseText = formatTopDemandResponse(lang, topCrop, enquiries, searches);
                } else {
                    responseText = localizedNav(lang, "/analytics?tab=demand");
                }
            }
            case "SHOW_SUPPLY" -> {
                Map<String, Object> supply = analyticsService.getSupplyAnalytics();
                int total = ((Number) supply.getOrDefault("totalAvailableListings", 0)).intValue();
                payload.put("totalAvailableListings", total);
                responseText = switch (lang) {
                    case "hi-IN" -> "प्लेटफ़ॉर्म पर अभी " + total + " सक्रिय फसल लिस्टिंग उपलब्ध हैं। आपूर्ति विश्लेषण खोल रहा हूँ।";
                    case "kn-IN" -> "ವೇದಿಕೆಯಲ್ಲಿ ಪ್ರಸ್ತುತ " + total + " ಸಕ್ರಿಯ ಬೆಳೆ ಪಟ್ಟಿಗಳು ಲಭ್ಯವಿವೆ. ಪೂರೈಕೆ ವಿಶ್ಲೇಷಣೆಯನ್ನು ತೆರೆಯುತ್ತಿದ್ದೇನೆ.";
                    default -> "There are currently " + total + " active crop listings on KrishiBazaar. Opening supply analytics.";
                };
            }
            case "NAVIGATE" -> responseText = localizedNav(lang, navigateTo);
            case "NAVIGATE_ROLE" -> {
                String requiredRole = intent.requiredRole();
                if (user == null) {
                    executed = false;
                    navigateTo = "/login";
                    responseText = localizedLoginRequired(lang, requiredRole);
                } else if (!requiredRole.equalsIgnoreCase(user.role())) {
                    executed = false;
                    navigateTo = null;
                    responseText = localizedRoleRestricted(lang, requiredRole);
                } else {
                    responseText = localizedNav(lang, navigateTo);
                }
            }
            case "REGISTRATION_HELP" -> responseText = localizedRegistrationHelp(lang, intent.requiredRole());
            case "FILL_FIELD" -> {
                payload.put("field", intent.field());
                payload.put("value", intent.value());
                payload.put("requiresConfirmation", true);
                responseText = localizedFillPrompt(lang, intent.field(), intent.value());
            }
            case "HELP" -> responseText = localizedHelpOverview(lang);
            default -> {
                executed = false;
                action = "UNSUPPORTED_COMMAND";
                responseText = localizedUnsupported(lang, message);
            }
        }

        persistLogs(user, conversationId, message, responseText, action, lang, executed);

        return new AssistantDtos.AssistantCommandResponse(
                true, lang, responseText, action, conversationId, navigateTo, payload
        );
    }

    public List<AssistantDtos.ConversationTurnDto> getHistory(AuthenticatedUser user, String conversationId) {
        if (user == null) return List.of();
        List<AssistantConversation> turns = (conversationId != null && !conversationId.isBlank())
                ? conversationRepository.findTop30ByUserIdAndConversationIdOrderByCreatedAtAsc(user.userId(), conversationId.trim())
                : conversationRepository.findTop20ByUserIdOrderByCreatedAtDesc(user.userId());

        return turns.stream()
                .map(t -> new AssistantDtos.ConversationTurnDto(
                        t.getId(), t.getConversationId(), t.getMessage(),
                        t.getResponse(), t.getAction(), t.getLanguage(), t.getCreatedAt()
                ))
                .toList();
    }

    public Map<String, Object> lookupPriceAsMap(String crop) {
        return lookupPriceData(crop).data();
    }

    private record PriceLookupResult(
            Map<String, Object> data,
            boolean hasListings,
            int listingCount,
            BigDecimal farmerAvg,
            String farmerUnit,
            boolean hasMandi,
            BigDecimal mandiPrice,
            String mandiUnit,
            String mandiMarket,
            boolean isDemoData
    ) {}

    private PriceLookupResult lookupPriceData(String crop) {
        String safeCrop = crop == null ? "" : crop.trim();
        String query = safeCrop.toLowerCase(Locale.ROOT);

        List<CropListing> matchingListings = listingRepository.findByStatusOrderByCreatedAtDesc("AVAILABLE")
                .stream()
                .filter(c -> c.getCropName().toLowerCase(Locale.ROOT).contains(query))
                .toList();

        List<MarketPrice> refPrices = marketPriceRepository
                .findByCropNameContainingIgnoreCaseOrderByPriceDateAsc(safeCrop);

        Map<String, Object> data = new LinkedHashMap<>();
        data.put("cropQuery", safeCrop);

        boolean hasListings = !matchingListings.isEmpty();
        BigDecimal farmerAvg = null;
        String farmerUnit = null;
        if (hasListings) {
            BigDecimal sum = matchingListings.stream()
                    .map(CropListing::getPricePerUnit)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            farmerAvg = sum.divide(BigDecimal.valueOf(matchingListings.size()), 2, RoundingMode.HALF_UP);
            farmerUnit = matchingListings.get(0).getUnit();
            data.put("farmerListingsCount", matchingListings.size());
            data.put("farmerAveragePrice", farmerAvg);
            data.put("farmerUnit", farmerUnit);
        } else {
            data.put("farmerListingsCount", 0);
        }

        boolean hasMandi = !refPrices.isEmpty();
        BigDecimal mandiPrice = null;
        String mandiUnit = null;
        String mandiMarket = null;
        boolean isDemoData = false;
        if (hasMandi) {
            MarketPrice latest = refPrices.get(refPrices.size() - 1);
            mandiPrice = latest.getAvgPrice();
            mandiUnit = latest.getUnit();
            mandiMarket = latest.getMarketName() + ", " + latest.getState();
            isDemoData = latest.isDemoData();
            data.put("referenceMandiPrice", mandiPrice);
            data.put("referenceMandiUnit", mandiUnit);
            data.put("referenceMarket", mandiMarket);
            data.put("referenceDate", latest.getPriceDate().toString());
            data.put("isDemoData", isDemoData);
        }

        return new PriceLookupResult(
                data, hasListings, matchingListings.size(), farmerAvg, farmerUnit,
                hasMandi, mandiPrice, mandiUnit, mandiMarket, isDemoData
        );
    }

    private Map<String, Object> summarizeListing(CropDtos.CropResponse c) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", c.id());
        map.put("cropName", c.cropName());
        map.put("pricePerUnit", c.pricePerUnit());
        map.put("unit", c.unit());
        map.put("state", c.farmerState());
        map.put("district", c.farmerDistrict());
        return map;
    }

    private void persistLogs(
            AuthenticatedUser user,
            String conversationId,
            String message,
            String response,
            String action,
            String lang,
            boolean executed
    ) {
        try {
            VoiceCommandLog log = new VoiceCommandLog();
            log.setUserId(user != null ? user.userId() : null);
            log.setUserRole(user != null ? user.role() : "GUEST");
            log.setTranscriptText(message.length() > 295 ? message.substring(0, 295) : message);
            log.setMatchedIntent(action);
            log.setExecuted(executed);
            log.setLanguageCode(lang);
            logRepository.save(log);

            if (user != null) {
                AssistantConversation turn = new AssistantConversation();
                turn.setUserId(user.userId());
                turn.setConversationId(conversationId);
                turn.setMessage(message);
                turn.setResponse(response);
                turn.setAction(action);
                turn.setLanguage(lang);
                conversationRepository.save(turn);
            }
        } catch (Exception ignored) {
            // Audit/history logging must never fail the user's assistant response.
        }
    }

    private String normalizeLanguage(String language) {
        return (language != null && SUPPORTED_LANGS.contains(language)) ? language : DEFAULT_LANG;
    }

    private String localizedCrop(String lang, String crop) {
        if (crop == null || crop.isBlank()) return "";
        Map<String, String> dict = LOCALIZED_CROPS.get(lang);
        return dict == null ? crop : dict.getOrDefault(crop.toLowerCase(Locale.ROOT), crop);
    }

    private String formatPriceResponse(String lang, String crop, PriceLookupResult r) {
        String name = localizedCrop(lang, crop);
        List<String> parts = new ArrayList<>();

        if (r.hasListings()) {
            parts.add(switch (lang) {
                case "hi-IN" -> "किसानों ने " + name + " की औसत कीमत ₹" + r.farmerAvg() + " प्रति " + r.farmerUnit()
                        + " रखी है (" + r.listingCount() + " लिस्टिंग)।";
                case "kn-IN" -> "ರೈತರು " + name + " ಗೆ ಸರಾಸರಿ ₹" + r.farmerAvg() + " ಪ್ರತಿ " + r.farmerUnit()
                        + " ಬೆಲೆ ನೀಡಿದ್ದಾರೆ (" + r.listingCount() + " ಪಟ್ಟಿ).";
                default -> "Farmers currently list " + name + " at ₹" + r.farmerAvg() + "/" + r.farmerUnit()
                        + " on average (" + r.listingCount() + " listing" + (r.listingCount() == 1 ? "" : "s") + ").";
            });
        }

        if (r.hasMandi()) {
            String demoTag = r.isDemoData() ? switch (lang) {
                case "hi-IN" -> " (डेमो संदर्भ डेटा)";
                case "kn-IN" -> " (ಡೆಮೊ ಉಲ್ಲೇಖ ಡೇಟಾ)";
                default -> " (demo reference data)";
            } : "";
            parts.add(switch (lang) {
                case "hi-IN" -> r.mandiMarket() + " मंडी का संदर्भ भाव ₹" + r.mandiPrice() + " प्रति " + r.mandiUnit() + " है" + demoTag + "।";
                case "kn-IN" -> r.mandiMarket() + " ಮಂಡಿ ಉಲ್ಲೇಖ ದರ ₹" + r.mandiPrice() + " ಪ್ರತಿ " + r.mandiUnit() + " ಆಗಿದೆ" + demoTag + ".";
                default -> "Reference " + r.mandiMarket() + " mandi rate is ₹" + r.mandiPrice() + "/" + r.mandiUnit() + demoTag + ".";
            });
        }

        if (parts.isEmpty()) {
            return switch (lang) {
                case "hi-IN" -> name + " के लिए अभी कोई लाइव भाव रिकॉर्ड नहीं मिला। बाज़ार में खोज खोल रहा हूँ।";
                case "kn-IN" -> name + " ಗೆ ಈಗ ಯಾವುದೇ ಲೈವ್ ಬೆಲೆ ದಾಖಲೆ ಲಭ್ಯವಿಲ್ಲ. ಮಾರುಕಟ್ಟೆ ಹುಡುಕಾಟವನ್ನು ತೆರೆಯುತ್ತಿದ್ದೇನೆ.";
                default -> "No live price records were found for " + name + ". Opening marketplace search.";
            };
        }

        return String.join(" ", parts);
    }

    private String formatSearchResponse(String lang, String crop, String state, int count) {
        String cropLabel = crop != null ? localizedCrop(lang, crop) : switch (lang) {
            case "hi-IN" -> "फसलें";
            case "kn-IN" -> "ಬೆಳೆಗಳು";
            default -> "crops";
        };
        String stateSuffix = (state != null && !state.isBlank()) ? " (" + state + ")" : "";
        return switch (lang) {
            case "hi-IN" -> count > 0
                    ? "बाज़ार में " + cropLabel + stateSuffix + " की " + count + " लिस्टिंग मिलीं।"
                    : "अभी बाज़ार में " + cropLabel + stateSuffix + " की कोई सक्रिय लिस्टिंग नहीं मिली। बाज़ार पेज खोल रहा हूँ।";
            case "kn-IN" -> count > 0
                    ? "ಮಾರುಕಟ್ಟೆಯಲ್ಲಿ " + cropLabel + stateSuffix + " ಗಾಗಿ " + count + " ಪಟ್ಟಿಗಳು ಕಂಡುಬಂದಿವೆ."
                    : "ಮಾರುಕಟ್ಟೆಯಲ್ಲಿ " + cropLabel + stateSuffix + " ಗಾಗಿ ಈಗ ಯಾವುದೇ ಸಕ್ರಿಯ ಪಟ್ಟಿ ಕಂಡುಬಂದಿಲ್ಲ. ಮಾರುಕಟ್ಟೆ ಪುಟವನ್ನು ತೆರೆಯುತ್ತಿದ್ದೇನೆ.";
            default -> count > 0
                    ? "Found " + count + " listing" + (count == 1 ? "" : "s") + " for " + cropLabel + stateSuffix + " in the marketplace."
                    : "No active listings found for " + cropLabel + stateSuffix + " right now. Opening marketplace.";
        };
    }

    private String formatTopDemandResponse(String lang, String crop, long enquiries, long searches) {
        String name = localizedCrop(lang, crop);
        return switch (lang) {
            case "hi-IN" -> name + " की मांग सबसे अधिक है: " + enquiries + " पूछताछ और " + searches + " खोज।";
            case "kn-IN" -> name + " ಗೆ ಅತಿ ಹೆಚ್ಚು ಬೇಡಿಕೆ ಇದೆ: " + enquiries + " ವಿಚಾರಣೆಗಳು ಮತ್ತು " + searches + " ಹುಡುಕಾಟಗಳು.";
            default -> name + " leads demand with " + enquiries + " enquiries and " + searches + " searches.";
        };
    }

    private String localizedNav(String lang, String path) {
        if ("/marketplace".equals(path)) return switch (lang) {
            case "hi-IN" -> "फसल बाज़ार खोल रहा हूँ।";
            case "kn-IN" -> "ಬೆಳೆ ಮಾರುಕಟ್ಟೆಯನ್ನು ತೆರೆಯುತ್ತಿದ್ದೇನೆ.";
            default -> "Opening the crop marketplace.";
        };
        if ("/analytics".equals(path)) return switch (lang) {
            case "hi-IN" -> "कृषि विश्लेषण डैशबोर्ड खोल रहा हूँ।";
            case "kn-IN" -> "ಕೃಷಿ ವಿಶ್ಲೇಷಣೆ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ತೆರೆಯುತ್ತಿದ್ದೇನೆ.";
            default -> "Opening the agricultural analytics dashboard.";
        };
        if ("/analytics?tab=demand".equals(path)) return switch (lang) {
            case "hi-IN" -> "फसल मांग विश्लेषण खोल रहा हूँ।";
            case "kn-IN" -> "ಬೆಳೆ ಬೇಡಿಕೆ ವಿಶ್ಲೇಷಣೆ ತೆರೆಯುತ್ತಿದ್ದೇನೆ.";
            default -> "Opening crop demand analytics.";
        };
        if ("/register/farmer".equals(path)) return switch (lang) {
            case "hi-IN" -> "किसान पंजीकरण पेज खोल रहा हूँ। जमा करने से पहले जानकारी जांच लें।";
            case "kn-IN" -> "ರೈತರ ನೋಂದಣಿ ಪುಟವನ್ನು ತೆರೆಯುತ್ತಿದ್ದೇನೆ. ಸಲ್ಲಿಸುವ ಮೊದಲು ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.";
            default -> "Opening farmer registration. Please review your details before submitting.";
        };
        if ("/register/customer".equals(path)) return switch (lang) {
            case "hi-IN" -> "ग्राहक पंजीकरण पेज खोल रहा हूँ।";
            case "kn-IN" -> "ಗ್ರಾಹಕರ ನೋಂದಣಿ ಪುಟವನ್ನು ತೆರೆಯುತ್ತಿದ್ದೇನೆ.";
            default -> "Opening customer registration.";
        };
        if ("/farmer/dashboard".equals(path)) return switch (lang) {
            case "hi-IN" -> "आपका किसान डैशबोर्ड खोल रहा हूँ।";
            case "kn-IN" -> "ನಿಮ್ಮ ರೈತ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ತೆರೆಯುತ್ತಿದ್ದೇನೆ.";
            default -> "Opening your farmer dashboard.";
        };
        if ("/farmer/add-crop".equals(path)) return switch (lang) {
            case "hi-IN" -> "नई फसल जोड़ने का पेज खोल रहा हूँ।";
            case "kn-IN" -> "ಹೊಸ ಬೆಳೆ ಸೇರಿಸುವ ಪುಟವನ್ನು ತೆರೆಯುತ್ತಿದ್ದೇನೆ.";
            default -> "Opening the add crop listing page.";
        };
        if ("/customer/dashboard".equals(path)) return switch (lang) {
            case "hi-IN" -> "आपका ग्राहक डैशबोर्ड खोल रहा हूँ।";
            case "kn-IN" -> "ನಿಮ್ಮ ಗ್ರಾಹಕ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ತೆರೆಯುತ್ತಿದ್ದೇನೆ.";
            default -> "Opening your customer dashboard.";
        };
        if ("/login".equals(path)) return switch (lang) {
            case "hi-IN" -> "लॉगिन पेज खोल रहा हूँ।";
            case "kn-IN" -> "ಲಾಗಿನ್ ಪುಟವನ್ನು ತೆರೆಯುತ್ತಿದ್ದೇನೆ.";
            default -> "Opening the login page.";
        };
        return switch (lang) {
            case "hi-IN" -> "कृषिबाज़ार होम पेज पर जा रहा हूँ।";
            case "kn-IN" -> "ಕೃಷಿಬಜಾರ್ ಮುಖಪುಟಕ್ಕೆ ಹೋಗುತ್ತಿದ್ದೇನೆ.";
            default -> "Navigating to KrishiBazaar home.";
        };
    }

    private String localizedLoginRequired(String lang, String role) {
        return switch (lang) {
            case "hi-IN" -> "कृपया पहले " + ("FARMER".equals(role) ? "किसान" : "ग्राहक") + " के रूप में लॉगिन करें।";
            case "kn-IN" -> "ಈ ವಿಭಾಗವನ್ನು ತೆರೆಯಲು ದಯವಿಟ್ಟು ಮೊದಲು " + ("FARMER".equals(role) ? "ರೈತರಾಗಿ" : "ಗ್ರಾಹಕರಾಗಿ") + " ಲಾಗಿನ್ ಆಗಿ.";
            default -> "Please sign in as a " + role.toLowerCase(Locale.ROOT) + " first to open this section.";
        };
    }

    private String localizedRoleRestricted(String lang, String role) {
        return switch (lang) {
            case "hi-IN" -> "यह अनुभाग केवल " + ("FARMER".equals(role) ? "किसान" : "ग्राहक") + " खातों के लिए उपलब्ध है।";
            case "kn-IN" -> "ಈ ವಿಭಾಗವು ಕೇವಲ " + ("FARMER".equals(role) ? "ರೈತ" : "ಗ್ರಾಹಕ") + " ಖಾತೆಗಳಿಗೆ ಮಾತ್ರ ಲಭ್ಯವಿದೆ.";
            default -> "This area is only available for " + role.toLowerCase(Locale.ROOT) + " accounts.";
        };
    }

    private String localizedRegistrationHelp(String lang, String role) {
        if ("FARMER".equals(role)) return switch (lang) {
            case "hi-IN" -> "किसान पंजीकरण के लिए Farmer चुनें, फोन नंबर और नाम भरें, खेत का स्थान और KYC विवरण जोड़ें, जांच करें और फिर जमा करें।";
            case "kn-IN" -> "ರೈತ ನೋಂದಣಿಗಾಗಿ ರೈತ ಆಯ್ಕೆ ಮಾಡಿ, ಫೋನ್ ಸಂಖ್ಯೆ ಮತ್ತು ಹೆಸರು ಭರ್ತಿ ಮಾಡಿ, ಕೃಷಿ ಸ್ಥಳ ಮತ್ತು KYC ವಿವರಗಳನ್ನು ನೀಡಿ, ಪರಿಶೀಲಿಸಿ ಮತ್ತು ಸಲ್ಲಿಸಿ.";
            default -> "For farmer registration, choose Farmer, enter your phone number and name, add your farm location and KYC details, review everything, and then submit.";
        };
        if ("CUSTOMER".equals(role)) return switch (lang) {
            case "hi-IN" -> "ग्राहक पंजीकरण के लिए Customer चुनें, फोन नंबर और नाम भरें, पता विवरण दें, जांचें और फिर जमा करें।";
            case "kn-IN" -> "ಗ್ರಾಹಕ ನೋಂದಣಿಗಾಗಿ ಗ್ರಾಹಕ ಆಯ್ಕೆ ಮಾಡಿ, ಫೋನ್ ಸಂಖ್ಯೆ ಮತ್ತು ಹೆಸರು ಭರ್ತಿ ಮಾಡಿ, ವಿಳಾಸ ವಿವರಗಳನ್ನು ನೀಡಿ, ಪರಿಶೀಲಿಸಿ ಮತ್ತು ಸಲ್ಲಿಸಿ.";
            default -> "For customer registration, choose Customer, enter your phone number and name, add your address details, review everything, and then submit.";
        };
        return switch (lang) {
            case "hi-IN" -> "फसल बेचने के लिए किसान चुनें या खरीदने के लिए ग्राहक चुनें। फोन नंबर और नाम भरें, बाकी विवरण पूरा करें, जांचें और जमा करें।";
            case "kn-IN" -> "ಬೆಳೆ ಮಾರಾಟ ಮಾಡಲು ರೈತ ಆಯ್ಕೆ ಮಾಡಿ ಅಥವಾ ಖರೀದಿಸಲು ಗ್ರಾಹಕ ಆಯ್ಕೆ ಮಾಡಿ. ಫೋನ್ ಸಂಖ್ಯೆ ಮತ್ತು ಹೆಸರು ನಮೂದಿಸಿ, ವಿವರಗಳನ್ನು ಪೂರ್ಣಗೊಳಿಸಿ, ಪರಿಶೀಲಿಸಿ ಮತ್ತು ಸಲ್ಲಿಸಿ.";
            default -> "Choose Farmer to sell crops or Customer to buy crops. Enter your phone number and name, complete the remaining details, review them, and submit.";
        };
    }

    private String localizedFillPrompt(String lang, String field, String value) {
        return switch (lang) {
            case "hi-IN" -> "क्या \"" + field + "\" में \"" + value + "\" भरें? फ़ॉर्म अपने आप जमा नहीं होता।";
            case "kn-IN" -> "\"" + field + "\" ನಲ್ಲಿ \"" + value + "\" ಭರ್ತಿ ಮಾಡಬೇಕೇ? ಫಾರ್ಮ್ ಸ್ವಯಂಚಾಲಿತವಾಗಿ ಸಲ್ಲುವುದಿಲ್ಲ.";
            default -> "Please confirm filling \"" + field + "\" with \"" + value + "\". Forms are never auto-submitted.";
        };
    }

    private String localizedHelpOverview(String lang) {
        return switch (lang) {
            case "hi-IN" -> "आप मुझसे फसल के भाव पूछ सकते हैं (जैसे \"आज टमाटर का भाव बताओ\"), फसलें खोज सकते हैं (\"टमाटर दिखाओ\"), या मांग विश्लेषण और बाज़ार खोलने के लिए कह सकते हैं।";
            case "kn-IN" -> "ನೀವು ಬೆಳೆ ಬೆಲೆ ಕೇಳಬಹುದು (\"ಇಂದಿನ ಟೊಮೇಟೊ ಬೆಲೆ ಎಷ್ಟು\"), ಬೆಳೆಗಳನ್ನು ಹುಡುಕಬಹುದು (\"ಟೊಮೆಟೊ ತೋರಿಸಿ\"), ಅಥವಾ ಬೇಡಿಕೆ ವಿಶ್ಲೇಷಣೆ ಮತ್ತು ಮಾರುಕಟ್ಟೆ ತೆರೆಯಲು ಹೇಳಬಹುದು.";
            default -> "You can ask for crop prices (e.g., \"Show today's tomato price\"), search crops (\"Show tomatoes\"), check top demand, or navigate to marketplace and analytics.";
        };
    }

    private String localizedUnsupported(String lang, String message) {
        return switch (lang) {
            case "hi-IN" -> "क्षमा करें, \"" + message + "\" समर्थित नहीं है। आप \"आज टमाटर का भाव बताओ\", \"टमाटर दिखाओ\", \"मांग विश्लेषण\" या \"बाज़ार खोलो\" पूछ सकते हैं।";
            case "kn-IN" -> "ಕ್ಷಮಿಸಿ, \"" + message + "\" ಇನ್ನೂ ಬೆಂಬಲಿತವಾಗಿಲ್ಲ. \"ಇಂದಿನ ಟೊಮೇಟೊ ಬೆಲೆ ಎಷ್ಟು\", \"ಟೊಮೆಟೊ ತೋರಿಸಿ\", \"ಬೇಡಿಕೆ\" ಅಥವಾ \"ಮಾರುಕಟ್ಟೆ\" ಎಂದು ಪ್ರಯತ್ನಿಸಿ.";
            default -> "Sorry, I couldn't handle \"" + message + "\" yet. Try \"Show today's tomato price\", \"Show tomatoes\", \"Show crop demand\", or \"Open marketplace\".";
        };
    }
}
