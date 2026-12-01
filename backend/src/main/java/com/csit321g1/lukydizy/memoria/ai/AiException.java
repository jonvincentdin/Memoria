package com.csit321g1.lukydizy.memoria.ai;

import org.springframework.http.HttpStatus;

/** An AI request failure with the HTTP status the client should see. */
public class AiException extends RuntimeException {

    private final HttpStatus status;

    public AiException(HttpStatus status, String message) {
        super(message);
        this.status = status;
    }

    public HttpStatus status() { return status; }
}
