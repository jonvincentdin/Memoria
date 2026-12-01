package com.csit321g1.lukydizy.memoria.shared.error;

/** Returns 403 with the supplied message. */
public class EmailNotVerifiedException extends RuntimeException {
    public EmailNotVerifiedException(String message) {
        super(message);
    }
}
