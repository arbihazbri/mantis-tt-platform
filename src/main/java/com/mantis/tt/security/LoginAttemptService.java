package com.mantis.tt.security;

import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Simple in-memory rate limiter for login attempts (RNF-SEC-004).
 */
@Service
public class LoginAttemptService {

    private static final int MAX_ATTEMPTS = 5;
    private static final long LOCKOUT_SECONDS = 900; // 15 minutes

    private final Map<String, AttemptRecord> attempts = new ConcurrentHashMap<>();

    public boolean isBlocked(String key) {
        AttemptRecord record = attempts.get(key);
        if (record == null) {
            return false;
        }
        if (record.blockedUntil != null && Instant.now().isBefore(record.blockedUntil)) {
            return true;
        }
        if (record.blockedUntil != null && Instant.now().isAfter(record.blockedUntil)) {
            attempts.remove(key);
        }
        return false;
    }

    public void loginFailed(String key) {
        AttemptRecord record = attempts.computeIfAbsent(key, k -> new AttemptRecord());
        record.count++;
        if (record.count >= MAX_ATTEMPTS) {
            record.blockedUntil = Instant.now().plusSeconds(LOCKOUT_SECONDS);
        }
    }

    public void loginSucceeded(String key) {
        attempts.remove(key);
    }

    public long secondsUntilUnblock(String key) {
        AttemptRecord record = attempts.get(key);
        if (record == null || record.blockedUntil == null) {
            return 0;
        }
        long seconds = record.blockedUntil.getEpochSecond() - Instant.now().getEpochSecond();
        return Math.max(0, seconds);
    }

    private static class AttemptRecord {
        int count = 0;
        Instant blockedUntil;
    }
}
