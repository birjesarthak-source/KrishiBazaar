package com.agribazaar.admin;

import com.agribazaar.common.ApiResponse;
import com.agribazaar.common.ResourceNotFoundException;
import com.agribazaar.farmer.Farmer;
import com.agribazaar.farmer.FarmerRepository;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.Map;

/** Simple Admin REST controller for verifying or rejecting farmer accounts. */
@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final FarmerRepository farmerRepository;

    public AdminController(FarmerRepository farmerRepository) {
        this.farmerRepository = farmerRepository;
    }

    public record AdminFarmerRow(
            Long id,
            String fullName,
            String mobileNumber,
            String email,
            String state,
            String district,
            String village,
            String verificationStatus,
            String verificationNotes,
            Instant createdAt
    ) {}

    private AdminFarmerRow toRow(Farmer f) {
        return new AdminFarmerRow(
                f.getId(),
                f.getUser().getFullName(),
                f.getUser().getMobileNumber(),
                f.getUser().getEmail(),
                f.getState(),
                f.getDistrict(),
                f.getVillage(),
                f.getVerificationStatus(),
                f.getVerificationNotes(),
                f.getCreatedAt()
        );
    }

    @GetMapping("/farmers")
    public ResponseEntity<ApiResponse<List<AdminFarmerRow>>> listFarmers() {
        List<AdminFarmerRow> rows = farmerRepository.findAll(Sort.by(Sort.Direction.DESC, "createdAt"))
                .stream()
                .map(this::toRow)
                .toList();
        return ResponseEntity.ok(ApiResponse.ok(rows));
    }

    @PatchMapping("/farmers/{id}/verify")
    @Transactional
    public ResponseEntity<ApiResponse<AdminFarmerRow>> verifyFarmer(
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, String> body
    ) {
        Farmer farmer = farmerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Farmer not found."));
        String note = (body != null && body.get("notes") != null && !body.get("notes").isBlank())
                ? body.get("notes").trim()
                : "Verified by Admin";
        farmer.setVerificationStatus("VERIFIED");
        farmer.setVerificationNotes(note);
        farmer = farmerRepository.save(farmer);
        return ResponseEntity.ok(ApiResponse.ok("Farmer verified.", toRow(farmer)));
    }

    @PatchMapping("/farmers/{id}/reject")
    @Transactional
    public ResponseEntity<ApiResponse<AdminFarmerRow>> rejectFarmer(
            @PathVariable Long id,
            @RequestBody(required = false) Map<String, String> body
    ) {
        Farmer farmer = farmerRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Farmer not found."));
        String note = (body != null && body.get("notes") != null && !body.get("notes").isBlank())
                ? body.get("notes").trim()
                : "Verification rejected by Admin";
        farmer.setVerificationStatus("REJECTED");
        farmer.setVerificationNotes(note);
        farmer = farmerRepository.save(farmer);
        return ResponseEntity.ok(ApiResponse.ok("Farmer verification rejected.", toRow(farmer)));
    }
}
