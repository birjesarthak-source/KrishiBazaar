package com.agribazaar.customer;

import com.agribazaar.common.ApiResponse;
import com.agribazaar.config.AuthenticatedUser;
import com.agribazaar.crop.dto.CropDtos;
import com.agribazaar.customer.dto.CustomerDtos;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/** Protected REST controller for Customer profile and favourite crops. */
@RestController
@RequestMapping("/api/customers")
public class CustomerController {

    private final CustomerService customerService;

    public CustomerController(CustomerService customerService) {
        this.customerService = customerService;
    }

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<CustomerDtos.CustomerProfileResponse>> getMyProfile(
            @AuthenticationPrincipal AuthenticatedUser user
    ) {
        return ResponseEntity.ok(ApiResponse.ok(customerService.getProfile(user.userId())));
    }

    @PutMapping("/me")
    public ResponseEntity<ApiResponse<CustomerDtos.CustomerProfileResponse>> updateMyProfile(
            @AuthenticationPrincipal AuthenticatedUser user,
            @Valid @RequestBody CustomerDtos.UpdateCustomerProfileRequest req
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Profile updated.", customerService.updateProfile(user.userId(), req)));
    }

    @GetMapping("/favourites")
    public ResponseEntity<ApiResponse<List<CropDtos.CropResponse>>> getFavourites(
            @AuthenticationPrincipal AuthenticatedUser user
    ) {
        return ResponseEntity.ok(ApiResponse.ok(customerService.getFavourites(user.userId())));
    }

    @PostMapping("/favourites/{cropId}")
    public ResponseEntity<ApiResponse<Map<String, Object>>> toggleFavourite(
            @AuthenticationPrincipal AuthenticatedUser user,
            @PathVariable Long cropId
    ) {
        return ResponseEntity.ok(ApiResponse.ok(customerService.toggleFavourite(user.userId(), cropId)));
    }
}
