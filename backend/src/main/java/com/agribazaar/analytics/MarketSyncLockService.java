package com.agribazaar.analytics;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;

@Service
public class MarketSyncLockService {
    private final MarketSyncLockRepository repository;

    public MarketSyncLockService(MarketSyncLockRepository repository) {
        this.repository = repository;
    }

    @Transactional
    public boolean tryAcquire(String lockName, Duration duration) {
        Instant now = Instant.now();
        return repository.acquire(lockName, now, now.plus(duration)) == 1;
    }

    @Transactional
    public void release(String lockName) {
        repository.release(lockName, Instant.now());
    }
}
