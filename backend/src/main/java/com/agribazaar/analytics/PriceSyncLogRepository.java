package com.agribazaar.analytics;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PriceSyncLogRepository extends JpaRepository<PriceSyncLog, Long> {

    Page<PriceSyncLog> findAllByOrderByStartedAtDesc(Pageable pageable);

    Optional<PriceSyncLog> findTopBySourceNameOrderByStartedAtDesc(String sourceName);

    List<PriceSyncLog> findTop10ByOrderByStartedAtDesc();
}
