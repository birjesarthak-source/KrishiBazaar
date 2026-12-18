package com.agribazaar.auth.dto;

import jakarta.validation.constraints.NotBlank;

/** DTO for mobile-number or email login. */
public class LoginRequest {

    @NotBlank(message = "Mobile number or email is required")
    private String identifier;

    @NotBlank(message = "Password is required")
    private String password;

    public String getIdentifier() { return identifier; }
    public void setIdentifier(String identifier) { this.identifier = identifier; }

    public String getPassword() { return password; }
    public void setPassword(String password) { this.password = password; }
}
