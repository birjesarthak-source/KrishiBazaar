package com.agribazaar.common;

/** Thrown when client input fails business validation (maps to HTTP 400). */
public class BadRequestException extends RuntimeException {
    public BadRequestException(String message) {
        super(message);
    }
}
