package com.csit321g1.lukydizy.memoria.auth;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

/**
 * Sends transactional email through SMTP. Delivery counts as configured only when
 * SPRING_MAIL_HOST (which creates the JavaMailSender) and MAIL_FROM are both set.
 */
@Service
public class EmailDelivery {

    private static final Logger log = LoggerFactory.getLogger(EmailDelivery.class);

    private final ObjectProvider<JavaMailSender> sender;
    private final String from;

    public EmailDelivery(ObjectProvider<JavaMailSender> sender, @Value("${app.mail.from:}") String from) {
        this.sender = sender;
        this.from = from;
    }

    public boolean configured() {
        return sender.getIfAvailable() != null && !from.isBlank();
    }

    /** Returns false instead of throwing so callers can report a truthful failure. */
    public boolean send(String to, String subject, String text) {
        JavaMailSender mail = sender.getIfAvailable();
        if (mail == null || from.isBlank()) return false;
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(from);
        message.setTo(to);
        message.setSubject(subject);
        message.setText(text);
        try {
            mail.send(message);
            return true;
        } catch (MailException exception) {
            // Never log the message body: it contains the one-time secret.
            log.warn("Email delivery failed: {}", exception.getClass().getSimpleName());
            return false;
        }
    }
}
