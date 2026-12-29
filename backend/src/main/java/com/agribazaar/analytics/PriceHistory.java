package com.agribazaar.analytics;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "price_history")
public class PriceHistory {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false, length = 120)
    private String commodity;
    @Column(name = "market_name", nullable = false, length = 120)
    private String marketName;
    @Column(name = "estimated_price", nullable = false, precision = 12, scale = 2)
    private BigDecimal estimatedPrice;
    @Column(name = "reporting_date", nullable = false)
    private LocalDate reportingDate;
    @Column(name = "source_count", nullable = false)
    private int sourceCount;
    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();
    public Long getId() { return id; }
    public String getCommodity() { return commodity; }
    public void setCommodity(String value) { commodity = value; }
    public String getMarketName() { return marketName; }
    public void setMarketName(String value) { marketName = value; }
    public BigDecimal getEstimatedPrice() { return estimatedPrice; }
    public void setEstimatedPrice(BigDecimal value) { estimatedPrice = value; }
    public LocalDate getReportingDate() { return reportingDate; }
    public void setReportingDate(LocalDate value) { reportingDate = value; }
    public int getSourceCount() { return sourceCount; }
    public void setSourceCount(int value) { sourceCount = value; }
    public Instant getCreatedAt() { return createdAt; }
}
