package com.agribazaar.common;

import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;

/**
 * Performs automated preliminary format, size, and consistency checks on uploaded farmer documents.
 *
 * IMPORTANT: Format validation and local checks do NOT establish government authenticity.
 * Documents always remain in a pending verification state until reviewed via an authorized process.
 */
@Service
public class DocumentValidationService {

    private static final Pattern AADHAR_PATTERN = Pattern.compile("^\\d{12}$");
    private static final Pattern PAN_PATTERN = Pattern.compile("^[A-Z]{5}\\d{4}[A-Z]$");
    private static final Pattern KISAN_ID_PATTERN = Pattern.compile("^[A-Z0-9-]{6,20}$");

    private static final long MAX_DOC_BYTES = 5L * 1024 * 1024;
    private static final java.util.Set<String> ALLOWED_RTC_MIME_TYPES = java.util.Set.of(
            "application/pdf",
            "image/jpeg",
            "image/jpg",
            "image/png"
    );

    public ValidationResult validateRtcDocument(
            String registeredName,
            String registeredState,
            String mimeType,
            long sizeBytes
    ) {
        List<String> notes = new ArrayList<>();
        boolean formatPassed = true;

        if (sizeBytes <= 0 || sizeBytes > MAX_DOC_BYTES) {
            formatPassed = false;
            notes.add("RTC file size must be between 1 byte and 5 MB.");
        } else {
            notes.add("RTC file size check passed.");
        }

        String normalizedMime = mimeType == null ? "" : mimeType.trim().toLowerCase();
        if (!normalizedMime.isEmpty()
                && !"application/octet-stream".equals(normalizedMime)
                && !ALLOWED_RTC_MIME_TYPES.contains(normalizedMime)) {
            formatPassed = false;
            notes.add("Unsupported RTC file format. Allowed: PDF, JPG, JPEG, or PNG.");
        } else {
            notes.add("RTC document format recorded.");
        }

        boolean registrationFieldsPresent = registeredName != null && !registeredName.isBlank()
                && registeredState != null && !registeredState.isBlank();

        if (registrationFieldsPresent) {
            notes.add("Registration profile fields present for review.");
        } else {
            notes.add("Incomplete registration fields.");
        }

        notes.add("Preliminary checks only — official authenticity requires authorized verification.");

        String status = (formatPassed && registrationFieldsPresent)
                ? "CHECKS_PASSED_PENDING_REVIEW"
                : "PENDING_VERIFICATION";

        return new ValidationResult(
                formatPassed,
                registrationFieldsPresent,
                "N/A",
                status,
                String.join(" ", notes)
        );
    }

    public ValidationResult validateSupportingDocument(
            String documentType,
            String documentNumber,
            String registeredName,
            String registeredState,
            String mimeType,
            long sizeBytes
    ) {
        List<String> notes = new ArrayList<>();
        boolean formatPassed = true;

        if (sizeBytes <= 0 || sizeBytes > 5L * 1024 * 1024) {
            formatPassed = false;
            notes.add("File size outside 1 byte – 5 MB range.");
        }

        String cleanDocType = documentType == null ? "" : documentType.trim().toUpperCase();
        String cleanNumber = documentNumber == null ? "" : documentNumber.replaceAll("\\s+", "").toUpperCase();

        switch (cleanDocType) {
            case "AADHAR" -> {
                if (!AADHAR_PATTERN.matcher(cleanNumber).matches()) {
                    formatPassed = false;
                    notes.add("Aadhar format invalid (expected 12 digits).");
                } else {
                    notes.add("Aadhar 12-digit format valid.");
                }
            }
            case "PAN" -> {
                if (!PAN_PATTERN.matcher(cleanNumber).matches()) {
                    formatPassed = false;
                    notes.add("PAN format invalid (expected 5 letters, 4 digits, 1 letter).");
                } else {
                    notes.add("PAN alphanumeric format valid.");
                }
            }
            case "FARMER_ID", "KISAN_CARD", "LAND_RECORD_7_12", "RTC" -> {
                if (!KISAN_ID_PATTERN.matcher(cleanNumber).matches()) {
                    formatPassed = false;
                    notes.add("Farmer ID / Land record reference must be 6–20 alphanumeric characters.");
                } else {
                    notes.add("Document reference format valid.");
                }
            }
            default -> {
                if (cleanNumber.length() < 4) {
                    formatPassed = false;
                    notes.add("Document reference number is too short.");
                } else {
                    notes.add("Generic supporting document recorded.");
                }
            }
        }

        boolean registrationFieldsPresent = registeredName != null && !registeredName.isBlank()
                && registeredState != null && !registeredState.isBlank();

        if (registrationFieldsPresent) {
            notes.add("Registration profile fields present for review.");
        } else {
            notes.add("Incomplete registration fields.");
        }

        notes.add("Preliminary checks only — official authenticity requires authorized verification.");

        String masked = maskNumber(cleanNumber);
        String status = (formatPassed && registrationFieldsPresent)
                ? "CHECKS_PASSED_PENDING_REVIEW"
                : "PENDING_VERIFICATION";

        return new ValidationResult(
                formatPassed,
                registrationFieldsPresent,
                masked,
                status,
                String.join(" ", notes)
        );
    }

    private String maskNumber(String clean) {
        if (clean == null || clean.isBlank()) return "N/A";
        if (clean.length() <= 4) return "XXXX";
        return "XXXX-" + clean.substring(clean.length() - 4);
    }

    public record ValidationResult(
            boolean formatCheckPassed,
            boolean detailsMatched,
            String maskedNumber,
            String verificationStatus,
            String summary
    ) {}
}
