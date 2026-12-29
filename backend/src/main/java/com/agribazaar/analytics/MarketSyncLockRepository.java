package com.agribazaar.analytics;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;

public interface MarketSyncLockRepository extends JpaRepository<MarketSyncLock, String> {
    @Modifying
    @Query("""
            UPDATE MarketSyncLock l
            SET l.lockedUntil = :until
            WHERE l.lockName = :lockName
              AND (l.lockedUntil IS NULL OR l.lockedUntil < :now)
            """)
    int acquire(@Param("lockName") String lockName,
                @Param("now") Instant now,
                @Param("until") Instant until);

    @Modifying
    @Query("""
            UPDATE MarketSyncLock l
            SET l.lockedUntil = :releasedAt
            WHERE l.lockName = :lockName
            """)
    int release(@Param("lockName") String lockName,
                @Param("releasedAt") Instant releasedAt);
}
