package com.agribazaar.analytics;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface CropDemandRepository extends JpaRepository<CropDemand, Long> {
    List<CropDemand> findAllByOrderByEnquiryCountDesc();
    Optional<CropDemand> findFirstByCropNameIgnoreCaseAndStateIgnoreCase(String cropName, String state);
}
