package com.agribazaar.farmer;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Parses English and Kannada OCR text from Karnataka RTC (Pahani) documents.
 * Marks missing/unreadable fields cleanly without fabricating values.
 */
public class RtcOcrParser {

    private static final Pattern SURVEY_PATTERN = Pattern.compile(
            "(?:survey[ \\t]*(?:no|number)?|sy\\.?[ \\t]*no|ಸರ್ವೆ[ \\t]*(?:ನಂ|ಸಂಖ್ಯೆ)?)[ \\t:.-]+([0-9]+(?:[ \\t]*/[ \\t]*[0-9A-Za-z*]+)?)",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE
    );
    private static final Pattern HISSA_PATTERN = Pattern.compile(
            "(?:hissa[ \\t]*(?:no|number)?|ಹಿಸ್ಸಾ[ \\t]*(?:ನಂ)?)[ \\t:.-]+([0-9A-Za-z/*-]+)",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE
    );
    private static final Pattern RTC_NO_PATTERN = Pattern.compile(
            "(?:rtc[ \\t]*(?:no|number|#)|pahani[ \\t]*(?:no|number|#)|ಪಹಣಿ[ \\t]*(?:ಸಂಖ್ಯೆ|ನಂ)?)[ \\t:.-]+([0-9A-Za-z/-]*[0-9][0-9A-Za-z/-]*)",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE
    );
    private static final Pattern VILLAGE_PATTERN = Pattern.compile(
            "(?:village|ಗ್ರಾಮ)[ \\t:.-]+([^\\r\\n,;]{2,40})",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE
    );
    private static final Pattern HOBLI_PATTERN = Pattern.compile(
            "(?:hobli|ಹೋಬಳಿ)[ \\t:.-]+([^\\r\\n,;]{2,40})",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE
    );
    private static final Pattern TALUK_PATTERN = Pattern.compile(
            "(?:taluk|taluka|ತಾಲ್ಲೂಕು|ತಾಲೂಕು)[ \\t:.-]+([^\\r\\n,;]{2,40})",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE
    );
    private static final Pattern DISTRICT_PATTERN = Pattern.compile(
            "(?:district|ಜಿಲ್ಲೆ)[ \\t:.-]+([^\\r\\n,;]{2,40})",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE
    );
    private static final Pattern EXTENT_PATTERN = Pattern.compile(
            "(?:extent|area|ವಿಸ್ತೀರ್ಣ)[ \\t:.-]+([0-9]+\\.[0-9]+[ \\t]*(?:acre|ac|gunta|hectare|ಎಕರೆ|ಗುಂಟೆ)?|[0-9]+[ \\t]*(?:acre|ac|gunta|hectare|ಎಕರೆ|ಗುಂಟೆ))",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE
    );
    private static final Pattern FARMER_PATTERN = Pattern.compile(
            "(?:khatedar|owner|farmer[ \\t]*name|ಖಾತೆದಾರ|ಹೆಸರು)[ \\t:.-]+([^\\r\\n,;]{2,60})",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE
    );
    private static final Pattern FATHER_PATTERN = Pattern.compile(
            "(?:father|husband|s/o|w/o|ತಂದೆ|ಗಂಡ)[ \\t:.-]+([^\\r\\n,;]{2,60})",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE
    );

    public Map<String, String> extractFields(String rawText) {
        Map<String, String> fields = new LinkedHashMap<>();
        String text = rawText == null ? "" : rawText;
        fields.put("farmerName", matchGroup(FARMER_PATTERN, text));
        fields.put("fatherName", matchGroup(FATHER_PATTERN, text));
        fields.put("rtcNumber", matchGroup(RTC_NO_PATTERN, text));
        fields.put("surveyNumber", matchGroup(SURVEY_PATTERN, text));
        fields.put("hissaNumber", matchGroup(HISSA_PATTERN, text));
        fields.put("village", matchGroup(VILLAGE_PATTERN, text));
        fields.put("hobli", matchGroup(HOBLI_PATTERN, text));
        fields.put("taluk", matchGroup(TALUK_PATTERN, text));
        fields.put("district", matchGroup(DISTRICT_PATTERN, text));
        fields.put("landExtent", matchGroup(EXTENT_PATTERN, text));
        return fields;
    }

    private String matchGroup(Pattern p, String text) {
        if (text.isBlank()) return "";
        Matcher m = p.matcher(text);
        if (!m.find()) return "";
        String val = m.group(1).trim();
        int nl = val.indexOf('\n');
        if (nl >= 0) val = val.substring(0, nl).trim();
        return val;
    }
}
