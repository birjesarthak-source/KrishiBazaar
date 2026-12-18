package com.agribazaar.order.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

/** DTOs for customer enquiries and direct farm-pickup orders. */
public class OrderDtos {

    public static class CreateEnquiryRequest {
        @NotNull
        private Long cropListingId;
        @NotNull
        @DecimalMin(value = "0.1", message = "Requested quantity must be positive")
        private BigDecimal requestedQuantity;
        private BigDecimal offeredPricePerUnit;
        @NotBlank(message = "Please enter an enquiry message")
        private String message;

        public Long getCropListingId() { return cropListingId; }
        public void setCropListingId(Long cropListingId) { this.cropListingId = cropListingId; }
        public BigDecimal getRequestedQuantity() { return requestedQuantity; }
        public void setRequestedQuantity(BigDecimal requestedQuantity) { this.requestedQuantity = requestedQuantity; }
        public BigDecimal getOfferedPricePerUnit() { return offeredPricePerUnit; }
        public void setOfferedPricePerUnit(BigDecimal offeredPricePerUnit) { this.offeredPricePerUnit = offeredPricePerUnit; }
        public String getMessage() { return message; }
        public void setMessage(String message) { this.message = message; }
    }

    public static class EnquiryStatusRequest {
        @NotBlank
        private String status; // ACCEPTED, REJECTED, CLOSED
        private String farmerReply;

        public String getStatus() { return status; }
        public void setStatus(String status) { this.status = status; }
        public String getFarmerReply() { return farmerReply; }
        public void setFarmerReply(String farmerReply) { this.farmerReply = farmerReply; }
    }

    public record EnquiryResponse(
            Long id,
            Long cropListingId,
            String cropName,
            String unit,
            BigDecimal listedPrice,
            Long customerId,
            String customerName,
            String customerMobile,
            Long farmerId,
            String farmerName,
            String farmerMobile,
            BigDecimal requestedQuantity,
            BigDecimal offeredPricePerUnit,
            String message,
            String status,
            String farmerReply,
            Instant createdAt
    ) {}

    public static class CreateOrderRequest {
        @NotNull
        private Long cropListingId;
        @NotNull
        @DecimalMin(value = "0.1", message = "Order quantity must be positive")
        private BigDecimal quantity;
        @NotBlank(message = "Delivery or pickup coordination address is required")
        private String deliveryAddress;
        private String pickupNotes;

        public Long getCropListingId() { return cropListingId; }
        public void setCropListingId(Long cropListingId) { this.cropListingId = cropListingId; }
        public BigDecimal getQuantity() { return quantity; }
        public void setQuantity(BigDecimal quantity) { this.quantity = quantity; }
        public String getDeliveryAddress() { return deliveryAddress; }
        public void setDeliveryAddress(String deliveryAddress) { this.deliveryAddress = deliveryAddress; }
        public String getPickupNotes() { return pickupNotes; }
        public void setPickupNotes(String pickupNotes) { this.pickupNotes = pickupNotes; }
    }

    public static class OrderStatusRequest {
        @NotBlank
        private String status;

        public String getStatus() { return status; }
        public void setStatus(String status) { this.status = status; }
    }

    public record OrderItemDto(
            Long cropListingId,
            String cropName,
            String unit,
            BigDecimal quantity,
            BigDecimal unitPrice,
            BigDecimal subtotal
    ) {}

    public record OrderResponse(
            Long id,
            Long customerId,
            String customerName,
            String customerMobile,
            Long farmerId,
            String farmerName,
            String farmerMobile,
            String farmerLocation,
            BigDecimal totalAmount,
            String deliveryAddress,
            String pickupNotes,
            String status,
            List<OrderItemDto> items,
            Instant createdAt
    ) {}
}
