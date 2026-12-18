package com.agribazaar.crop;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface CropListingRepository extends JpaRepository<CropListing, Long> {
    List<CropListing> findByFarmerIdOrderByCreatedAtDesc(Long farmerId);
    List<CropListing> findByStatusOrderByCreatedAtDesc(String status);
    long countByStatus(String status);
    List<CropListing> findAllByOrderByCreatedAtDesc();
}
