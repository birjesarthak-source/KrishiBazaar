package com.agribazaar.crop;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface CropListingRepository extends JpaRepository<CropListing, Long> {
    @EntityGraph(attributePaths = {"farmer", "farmer.user", "category", "media"})
    List<CropListing> findByFarmerIdOrderByCreatedAtDesc(Long farmerId);

    @EntityGraph(attributePaths = {"farmer", "farmer.user", "category", "media"})
    List<CropListing> findByStatusOrderByCreatedAtDesc(String status);

    @Override
    @EntityGraph(attributePaths = {"farmer", "farmer.user", "category", "media"})
    Optional<CropListing> findById(Long id);

    long countByStatus(String status);

    @EntityGraph(attributePaths = {"farmer", "farmer.user", "category", "media"})
    List<CropListing> findAllByOrderByCreatedAtDesc();
}
