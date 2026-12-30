package com.agribazaar.analytics;

import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface PriceSourceRepository extends JpaRepository<PriceSource, Long> {
    Optional<PriceSource> findBySourceNameIgnoreCase(String sourceName);
}
