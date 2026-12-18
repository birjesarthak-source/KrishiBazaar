package com.agribazaar.customer;

import com.agribazaar.crop.CropListing;
import jakarta.persistence.*;
import java.time.Instant;

/** Tracks a customer's saved/favourite crop listings. */
@Entity
@Table(
        name = "favourites",
        uniqueConstraints = @UniqueConstraint(columnNames = {"customer_id", "crop_listing_id"})
)
public class Favourite {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "customer_id", nullable = false)
    private Customer customer;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "crop_listing_id", nullable = false)
    private CropListing cropListing;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Customer getCustomer() { return customer; }
    public void setCustomer(Customer customer) { this.customer = customer; }

    public CropListing getCropListing() { return cropListing; }
    public void setCropListing(CropListing cropListing) { this.cropListing = cropListing; }

    public Instant getCreatedAt() { return createdAt; }
}
