package com.csit321g1.lukydizy.memoria.shared.error;

/** Returns 429 with the supplied message. */
public class TooManyRequestsException extends RuntimeException {
    public TooManyRequestsException(String message) {
        super(message);
    }
}
