package com.agribazaar.farmer;

import com.agribazaar.common.ApiResponse;
import com.agribazaar.config.AuthenticatedUser;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.Map;

@RestController
public class RtcController {

    private final RtcService rtcService;

    public RtcController(RtcService rtcService) {
        this.rtcService = rtcService;
    }

    @PostMapping(value = "/api/rtc/extract", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<Map<String, Object>>> extractOcrFarmerBlocked() {
        throw new com.agribazaar.common.UnauthorizedActionException(
                "OCR extraction is restricted to authorized administrators."
        );
    }

    @PostMapping({"/api/rtc/submit", "/api/rtc/resubmit"})
    public ResponseEntity<ApiResponse<RtcVerification>> submitRtc(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestBody Map<String, Object> payload
    ) {
        RtcVerification saved = rtcService.submitApplication(user.userId(), payload);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("RTC document uploaded successfully. Awaiting admin verification.", saved));
    }

    @PostMapping("/api/admin/rtc/applications/{id}/extract")
    public ResponseEntity<ApiResponse<Map<String, Object>>> adminExtractOcr(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, String> body
    ) {
        String ocrText = body != null ? body.get("ocrText") : "";
        return ResponseEntity.ok(ApiResponse.ok(
                "RTC details extracted for admin review.",
                rtcService.adminExtractOcrFields(id, ocrText)
        ));
    }

    @GetMapping("/api/rtc/my")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getMyRtc(
            @AuthenticationPrincipal AuthenticatedUser user
    ) {
        return ResponseEntity.ok(ApiResponse.ok(rtcService.getMyRtcStatus(user.userId())));
    }

    @GetMapping("/api/admin/rtc/applications")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getAdminApplications(
            @RequestParam(required = false) String status
    ) {
        return ResponseEntity.ok(ApiResponse.ok(rtcService.getAdminApplications(status)));
    }

    @GetMapping("/api/admin/rtc/applications/{id}")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getAdminApplicationDetails(
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(ApiResponse.ok(rtcService.getAdminApplicationDetails(id)));
    }

    @PatchMapping("/api/admin/rtc/applications/{id}/approve")
    public ResponseEntity<ApiResponse<RtcVerification>> approveApplication(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, Object> body
    ) {
        String comments = body != null && body.get("comments") != null ? body.get("comments").toString() : null;
        @SuppressWarnings("unchecked")
        Map<String, Object> verifiedFields = body != null && body.get("verifiedFields") instanceof Map<?, ?> m
                ? (Map<String, Object>) m : null;
        return ResponseEntity.ok(ApiResponse.ok("RTC application verified and approved.",
                rtcService.approveApplication(id, user.userId(), comments, verifiedFields)));
    }

    @PatchMapping("/api/admin/rtc/applications/{id}/reject")
    public ResponseEntity<ApiResponse<RtcVerification>> rejectApplication(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id,
            @RequestBody Map<String, String> body
    ) {
        String reason = body != null ? body.get("rejectionReason") : null;
        String comments = body != null ? body.get("comments") : null;
        return ResponseEntity.ok(ApiResponse.ok("RTC application rejected.",
                rtcService.rejectApplication(id, user.userId(), reason, comments)));
    }
}
