package com.agribazaar.analytics;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface PriceEstimateRepository extends JpaRepository<PriceEstimate, Long> {
    List<PriceEstimate> findByCommodityContainingIgnoreCaseOrderByCalculatedAtDesc(String commodity);
}
