package com.agribazaar.analytics;

import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface RetailPriceRecordRepository extends JpaRepository<RetailPriceRecord, Long> {

    Optional<RetailPriceRecord> findByCommodityIgnoreCaseAndStateIgnoreCaseAndCentreIgnoreCaseAndReportDateAndSourceName(
            String commodity, String state, String centre, LocalDate reportDate, String sourceName
    );

    List<RetailPriceRecord> findAllByOrderByReportDateDesc();

    List<RetailPriceRecord> findByStateIgnoreCaseOrderByReportDateDesc(String state);

    List<RetailPriceRecord> findByCommodityIgnoreCaseOrderByReportDateDesc(String commodity);
}
