package com.agribazaar.analytics;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "price_sources", uniqueConstraints = @UniqueConstraint(name = "uk_price_source_name", columnNames = "source_name"))
public class PriceSource {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(name = "source_name", nullable = false, length = 80)
    private String sourceName;
    @Column(name = "provider_type", nullable = false, length = 40)
    private String providerType;
    @Column(nullable = false, length = 20)
    private String status = "UNKNOWN";
    @Column(name = "last_successful_sync")
    private Instant lastSuccessfulSync;
    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    public PriceSource() { }
    public PriceSource(String sourceName, String providerType, String status) {
        this.sourceName = sourceName; this.providerType = providerType; this.status = status;
    }
    public Long getId() { return id; }
    public String getSourceName() { return sourceName; }
    public void setSourceName(String sourceName) { this.sourceName = sourceName; }
    public String getProviderType() { return providerType; }
    public void setProviderType(String providerType) { this.providerType = providerType; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public Instant getLastSuccessfulSync() { return lastSuccessfulSync; }
    public void setLastSuccessfulSync(Instant lastSuccessfulSync) { this.lastSuccessfulSync = lastSuccessfulSync; }
    public Instant getCreatedAt() { return createdAt; }
}
