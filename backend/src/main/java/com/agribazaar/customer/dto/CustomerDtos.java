package com.agribazaar.customer.dto;

import jakarta.validation.constraints.NotBlank;

/** DTOs for Customer profile and favourite crops. */
public class CustomerDtos {

    public record CustomerProfileResponse(
            Long id,
            Long userId,
            String fullName,
            String mobileNumber,
            String email,
            String address,
            String state,
            String district
    ) {}

    public static class UpdateCustomerProfileRequest {
        @NotBlank
        private String fullName;
        @NotBlank
        private String address;
        @NotBlank
        private String state;
        @NotBlank
        private String district;

        public String getFullName() { return fullName; }
        public void setFullName(String fullName) { this.fullName = fullName; }
        public String getAddress() { return address; }
        public void setAddress(String address) { this.address = address; }
        public String getState() { return state; }
        public void setState(String state) { this.state = state; }
        public String getDistrict() { return district; }
        public void setDistrict(String district) { this.district = district; }
    }
}
