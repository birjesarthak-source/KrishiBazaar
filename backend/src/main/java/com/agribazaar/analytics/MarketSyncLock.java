package com.agribazaar.analytics;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;

@Entity
@Table(name = "market_sync_locks")
public class MarketSyncLock {
    @Id
    @Column(name = "lock_name", length = 80)
    private String lockName;

    @Column(name = "locked_until", nullable = false)
    private Instant lockedUntil;

    public MarketSyncLock() { }

    public MarketSyncLock(String lockName, Instant lockedUntil) {
        this.lockName = lockName;
        this.lockedUntil = lockedUntil;
    }

    public String getLockName() { return lockName; }
    public Instant getLockedUntil() { return lockedUntil; }
    public void setLockedUntil(Instant lockedUntil) { this.lockedUntil = lockedUntil; }
}
