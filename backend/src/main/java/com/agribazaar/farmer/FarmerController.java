package com.agribazaar.farmer;

import com.agribazaar.common.ApiResponse;
import com.agribazaar.config.AuthenticatedUser;
import com.agribazaar.crop.dto.CropDtos;
import com.agribazaar.farmer.dto.FarmerDtos;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

/** Protected REST controller for authenticated Farmers (`/api/farmers/**`). */
@RestController
@RequestMapping("/api/farmers")
public class FarmerController {

    private final FarmerService farmerService;

    public FarmerController(FarmerService farmerService) {
        this.farmerService = farmerService;
    }

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<FarmerDtos.FarmerProfileResponse>> getMyProfile(
            @AuthenticationPrincipal AuthenticatedUser user
    ) {
        return ResponseEntity.ok(ApiResponse.ok(farmerService.getProfile(user.userId())));
    }

    @PutMapping("/me")
    public ResponseEntity<ApiResponse<FarmerDtos.FarmerProfileResponse>> updateMyProfile(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody FarmerDtos.UpdateFarmerProfileRequest req
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Profile updated.", farmerService.updateProfile(user.userId(), req)));
    }

    @GetMapping("/dashboard")
    public ResponseEntity<ApiResponse<FarmerDtos.FarmerDashboardResponse>> getDashboard(
            @AuthenticationPrincipal AuthenticatedUser user
    ) {
        return ResponseEntity.ok(ApiResponse.ok(farmerService.getDashboard(user.userId())));
    }

    @PostMapping(value = "/documents", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<FarmerDtos.DocumentDto>> uploadDocument(
            @AuthenticationPrincipal AuthenticatedUser user,
            @RequestParam("documentType") String documentType,
            @RequestParam("documentNumber") String documentNumber,
            @RequestParam("file") MultipartFile file
    ) {
        var doc = farmerService.uploadDocument(user.userId(), documentType, documentNumber, file);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Document uploaded and preliminary format check completed.", doc));
    }

    @GetMapping("/crops")
    public ResponseEntity<ApiResponse<List<CropDtos.CropResponse>>> getMyCrops(
            @AuthenticationPrincipal AuthenticatedUser user
    ) {
        return ResponseEntity.ok(ApiResponse.ok(farmerService.getMyCrops(user.userId())));
    }

    @PostMapping(value = "/crops", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<ApiResponse<CropDtos.CropResponse>> createCropJson(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody FarmerDtos.CropListingRequest req
    ) {
        var created = farmerService.createCrop(user.userId(), req, null, null);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Crop listing published.", created));
    }

    @PostMapping(value = "/crops", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<CropDtos.CropResponse>> createCropMultipart(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @ModelAttribute FarmerDtos.CropListingRequest req,
            @RequestPart(value = "images", required = false) List<MultipartFile> images,
            @RequestPart(value = "video", required = false) MultipartFile video
    ) {
        var created = farmerService.createCrop(user.userId(), req, images, video);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Crop listing published with media.", created));
    }

    @PutMapping("/crops/{id}")
    public ResponseEntity<ApiResponse<CropDtos.CropResponse>> updateCrop(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id,
            @Valid @RequestBody FarmerDtos.CropListingRequest req
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Crop listing updated.", farmerService.updateCrop(user.userId(), id, req)));
    }

    @PatchMapping("/crops/{id}/sold")
    public ResponseEntity<ApiResponse<CropDtos.CropResponse>> markCropSold(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Crop marked as SOLD.", farmerService.markCropSold(user.userId(), id)));
    }

    @DeleteMapping("/crops/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteCrop(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long id
    ) {
        farmerService.deleteCrop(user.userId(), id);
        return ResponseEntity.ok(ApiResponse.ok("Crop listing deleted.", null));
    }
}
