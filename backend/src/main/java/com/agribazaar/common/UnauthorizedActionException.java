package com.agribazaar.common;

/** Thrown when an authenticated user attempts to access another user's private record (HTTP 403). */
public class UnauthorizedActionException extends RuntimeException {
    public UnauthorizedActionException(String message) {
        super(message);
    }
}
