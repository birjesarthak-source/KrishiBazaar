package com.agribazaar.auth;

import com.agribazaar.common.ApiResponse;
import com.agribazaar.common.BadRequestException;
import com.agribazaar.config.AuthenticatedUser;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.Map;

@RestController
@RequestMapping("/api/user/language")
public class LanguagePreferenceController {

    private final UserLanguagePreferenceRepository prefRepository;

    public LanguagePreferenceController(UserLanguagePreferenceRepository prefRepository) {
        this.prefRepository = prefRepository;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<Map<String, Object>>> getLanguage(
            @AuthenticationPrincipal AuthenticatedUser user
    ) {
        var found = prefRepository.findById(user.userId());
        String lang = found.map(UserLanguagePreference::getPreferredLanguage).orElse("en");
        return ResponseEntity.ok(ApiResponse.ok(Map.of(
                "language", lang,
                "configured", found.isPresent()
        )));
    }

    @PutMapping
    public ResponseEntity<ApiResponse<Map<String, String>>> setLanguage(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestBody Map<String, String> body
    ) {
        String lang = body != null ? body.getOrDefault("language", "en").trim().toLowerCase() : "en";
        if (!"en".equals(lang) && !"kn".equals(lang)) {
            throw new BadRequestException("Language must be 'en' or 'kn'.");
        }
        UserLanguagePreference pref = prefRepository.findById(user.userId()).orElseGet(UserLanguagePreference::new);
        pref.setUserId(user.userId());
        pref.setPreferredLanguage(lang);
        pref.setUpdatedAt(Instant.now());
        prefRepository.save(pref);
        return ResponseEntity.ok(ApiResponse.ok("Language preference saved.", Map.of("language", lang)));
    }
}
