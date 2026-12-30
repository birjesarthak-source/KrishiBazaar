package com.agribazaar.order;

import com.agribazaar.crop.CropListing;
import com.agribazaar.customer.Customer;
import com.agribazaar.farmer.Farmer;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.Instant;

/** Direct price/quantity enquiry sent by a customer to a farmer. */
@Entity
@Table(name = "enquiries")
public class Enquiry {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "customer_id", nullable = false)
    private Customer customer;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "farmer_id", nullable = false)
    private Farmer farmer;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "crop_listing_id", nullable = false)
    private CropListing cropListing;

    @Column(name = "requested_quantity", nullable = false, precision = 12, scale = 2)
    private BigDecimal requestedQuantity;

    @Column(name = "offered_price_per_unit", precision = 12, scale = 2)
    private BigDecimal offeredPricePerUnit;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String message;

    @Column(nullable = false, length = 20)
    private String status = "PENDING";

    @Column(name = "farmer_reply", length = 500)
    private String farmerReply;

    @Column(name = "counter_price_per_unit", precision = 12, scale = 2)
    private BigDecimal counterPricePerUnit;

    @Column(name = "last_actor_role", length = 20)
    private String lastActorRole;

    @Column(name = "expires_at")
    private Instant expiresAt;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt = Instant.now();

    @PreUpdate
    public void onUpdate() {
        this.updatedAt = Instant.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Customer getCustomer() { return customer; }
    public void setCustomer(Customer customer) { this.customer = customer; }

    public Farmer getFarmer() { return farmer; }
    public void setFarmer(Farmer farmer) { this.farmer = farmer; }

    public CropListing getCropListing() { return cropListing; }
    public void setCropListing(CropListing cropListing) { this.cropListing = cropListing; }

    public BigDecimal getRequestedQuantity() { return requestedQuantity; }
    public void setRequestedQuantity(BigDecimal requestedQuantity) { this.requestedQuantity = requestedQuantity; }

    public BigDecimal getOfferedPricePerUnit() { return offeredPricePerUnit; }
    public void setOfferedPricePerUnit(BigDecimal offeredPricePerUnit) { this.offeredPricePerUnit = offeredPricePerUnit; }

    public String getMessage() { return message; }
    public void setMessage(String message) { this.message = message; }

    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }

    public String getFarmerReply() { return farmerReply; }
    public void setFarmerReply(String farmerReply) { this.farmerReply = farmerReply; }

    public BigDecimal getCounterPricePerUnit() { return counterPricePerUnit; }
    public void setCounterPricePerUnit(BigDecimal counterPricePerUnit) { this.counterPricePerUnit = counterPricePerUnit; }

    public String getLastActorRole() { return lastActorRole; }
    public void setLastActorRole(String lastActorRole) { this.lastActorRole = lastActorRole; }

    public Instant getExpiresAt() { return expiresAt; }
    public void setExpiresAt(Instant expiresAt) { this.expiresAt = expiresAt; }

    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
