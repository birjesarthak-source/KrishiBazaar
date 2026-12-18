package com.agribazaar.common;

/** Thrown when a requested entity does not exist in MySQL (maps to HTTP 404). */
public class ResourceNotFoundException extends RuntimeException {
    public ResourceNotFoundException(String message) {
        super(message);
    }
}
