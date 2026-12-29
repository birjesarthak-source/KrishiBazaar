package com.agribazaar.analytics;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.time.LocalDate;

public interface PriceHistoryRepository extends JpaRepository<PriceHistory, Long> {
    List<PriceHistory> findByCommodityContainingIgnoreCaseAndMarketNameContainingIgnoreCaseOrderByReportingDateAsc(
            String commodity, String marketName);
    Optional<PriceHistory> findFirstByCommodityIgnoreCaseAndMarketNameIgnoreCaseAndReportingDate(
            String commodity, String marketName, LocalDate reportingDate);
}
