package com.csit321g1.lukydizy.memoria.sharing;

import org.springframework.http.HttpStatus;

/** A sharing failure with the HTTP status the client should see. */
public class SharingException extends RuntimeException {

    private final HttpStatus status;

    public SharingException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }

    public HttpStatus status() { return status; }
}
