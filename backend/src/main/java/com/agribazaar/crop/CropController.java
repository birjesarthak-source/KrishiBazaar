package com.agribazaar.crop;

import com.agribazaar.common.ApiResponse;
import com.agribazaar.crop.dto.CropDtos;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

/** Public REST controller for browsing, searching, and locating crops. */
@RestController
@RequestMapping("/api/crops")
public class CropController {

    private final CropService cropService;

    public CropController(CropService cropService) {
        this.cropService = cropService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<CropDtos.CropResponse>>> getAllCrops() {
        return ResponseEntity.ok(ApiResponse.ok(cropService.getAvailableCrops()));
    }

    @GetMapping("/categories")
    public ResponseEntity<ApiResponse<List<CropDtos.CategoryDto>>> getCategories() {
        return ResponseEntity.ok(ApiResponse.ok(cropService.getAllCategories()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<CropDtos.CropResponse>> getCropById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(cropService.getCropById(id)));
    }

    @GetMapping("/search")
    public ResponseEntity<ApiResponse<List<CropDtos.CropResponse>>> searchCrops(
            @RequestParam(required = false) String query,
            @RequestParam(required = false) String category,
            @RequestParam(required = false) String state,
            @RequestParam(required = false) String district,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(required = false) BigDecimal minQuantity,
            @RequestParam(required = false) String cultivationType,
            @RequestParam(required = false) Double lat,
            @RequestParam(required = false) Double lng,
            @RequestParam(required = false) Double maxDistanceKm,
            @RequestParam(required = false, defaultValue = "recent") String sortBy
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                cropService.searchCrops(
                        query, category, state, district, minPrice, maxPrice,
                        minQuantity, cultivationType, lat, lng, maxDistanceKm, sortBy
                )
        ));
    }

    @GetMapping("/nearby")
    public ResponseEntity<ApiResponse<List<CropDtos.CropResponse>>> getNearbyCrops(
            @RequestParam Double lat,
            @RequestParam Double lng,
            @RequestParam(required = false, defaultValue = "150") Double radiusKm
    ) {
        return ResponseEntity.ok(ApiResponse.ok(cropService.getNearbyCrops(lat, lng, radiusKm)));
    }
}
