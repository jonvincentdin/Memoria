package com.csit321g1.lukydizy.memoria.attempts;

import java.util.List;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/**
 * Brings quiz_attempts tables created before quiz modes up to date. ddl-auto=update adds columns but never
 * relaxes existing ones, so older databases still require completed_at and only allow status COMPLETED,
 * which makes every IN_PROGRESS draft (saved when a quiz opens) fail. Each statement is safe to repeat.
 */
@Component
public class QuizAttemptSchemaRepair implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(QuizAttemptSchemaRepair.class);

    static final List<String> STATEMENTS = List.of(
        "ALTER TABLE quiz_attempts ALTER COLUMN completed_at DROP NOT NULL",
        "ALTER TABLE quiz_attempts DROP CONSTRAINT IF EXISTS quiz_attempts_status_check",
        "ALTER TABLE quiz_attempts ADD CONSTRAINT quiz_attempts_status_check"
            + " CHECK (status IN ('IN_PROGRESS', 'COMPLETED', 'TIMED_OUT'))"
    );

    private final JdbcTemplate jdbc;

    public QuizAttemptSchemaRepair(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public void run(ApplicationArguments args) {
        for (String statement : STATEMENTS) {
            try {
                jdbc.execute(statement);
            } catch (DataAccessException e) {
                log.warn("Could not update quiz_attempts schema ({}): {}", statement, e.getMostSpecificCause().getMessage());
            }
        }
    }
}
