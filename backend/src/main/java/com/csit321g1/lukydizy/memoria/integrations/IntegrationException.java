package com.csit321g1.lukydizy.memoria.integrations;

import org.springframework.http.HttpStatus;

/** A connected-service failure with the HTTP status the client should see. */
public class IntegrationException extends RuntimeException {

    private final HttpStatus status;

    public IntegrationException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }

    public HttpStatus status() { return status; }
}
