package com.csit321g1.lukydizy.memoria.shared.error;

/** Returns 503 with the supplied message. */
public class ServiceUnavailableException extends RuntimeException {
    public ServiceUnavailableException(String message) {
        super(message);
    }
}
