package com.agribazaar.analytics;

import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface MarketPriceRepository extends JpaRepository<MarketPrice, Long> {
    List<MarketPrice> findAllByOrderByPriceDateAsc();
    List<MarketPrice> findByCropNameContainingIgnoreCaseOrderByPriceDateAsc(String cropName);
    Optional<MarketPrice> findFirstByCropNameIgnoreCaseAndMarketNameIgnoreCaseAndPriceDate(
            String cropName, String marketName, LocalDate priceDate
    );
    long countByDemoDataFalse();
}
