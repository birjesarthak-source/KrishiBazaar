package com.agribazaar.analytics;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;

@Entity
@Table(name = "retail_price_history")
public class RetailPriceRecord {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 120)
    private String commodity;

    @Column(nullable = false, length = 80)
    private String state;

    @Column(nullable = false, length = 120)
    private String centre;

    @Column(length = 80)
    private String district;

    @Column(name = "retail_price", nullable = false, precision = 12, scale = 2)
    private BigDecimal retailPrice;

    @Column(name = "wholesale_price", precision = 12, scale = 2)
    private BigDecimal wholesalePrice;

    @Column(nullable = false, length = 20)
    private String unit = "kg";

    @Column(name = "report_date", nullable = false)
    private LocalDate reportDate;

    @Column(name = "geographic_scope", nullable = false, length = 20)
    private String geographicScope = "CENTRE";

    @Column(name = "source_name", nullable = false, length = 120)
    private String sourceName = "DOCA_PMS_IMPORT";

    @Column(name = "source_url", length = 500)
    private String sourceUrl;

    @Column(name = "data_type", nullable = false, length = 30)
    private String dataType = "ACTUAL_GOVERNMENT";

    @Column(name = "validation_status", nullable = false, length = 30)
    private String validationStatus = "VALID";

    @Column(name = "retrieved_at", nullable = false)
    private Instant retrievedAt = Instant.now();

    public Long getId() { return id; }
    public String getCommodity() { return commodity; }
    public void setCommodity(String commodity) { this.commodity = commodity; }
    public String getState() { return state; }
    public void setState(String state) { this.state = state; }
    public String getCentre() { return centre; }
    public void setCentre(String centre) { this.centre = centre; }
    public String getDistrict() { return district; }
    public void setDistrict(String district) { this.district = district; }
    public BigDecimal getRetailPrice() { return retailPrice; }
    public void setRetailPrice(BigDecimal retailPrice) { this.retailPrice = retailPrice; }
    public BigDecimal getWholesalePrice() { return wholesalePrice; }
    public void setWholesalePrice(BigDecimal wholesalePrice) { this.wholesalePrice = wholesalePrice; }
    public String getUnit() { return unit; }
    public void setUnit(String unit) { this.unit = unit; }
    public LocalDate getReportDate() { return reportDate; }
    public void setReportDate(LocalDate reportDate) { this.reportDate = reportDate; }
    public String getGeographicScope() { return geographicScope; }
    public void setGeographicScope(String geographicScope) { this.geographicScope = geographicScope; }
    public String getSourceName() { return sourceName; }
    public void setSourceName(String sourceName) { this.sourceName = sourceName; }
    public String getSourceUrl() { return sourceUrl; }
    public void setSourceUrl(String sourceUrl) { this.sourceUrl = sourceUrl; }
    public String getDataType() { return dataType; }
    public void setDataType(String dataType) { this.dataType = dataType; }
    public String getValidationStatus() { return validationStatus; }
    public void setValidationStatus(String validationStatus) { this.validationStatus = validationStatus; }
    public Instant getRetrievedAt() { return retrievedAt; }
    public void setRetrievedAt(Instant retrievedAt) { this.retrievedAt = retrievedAt; }
}
