package com.learntrack.common;

import jakarta.servlet.http.HttpServletRequest;
import java.time.DateTimeException;
import java.time.LocalDate;
import java.time.ZoneId;
import org.springframework.stereotype.Component;

/**
 * "Today" for the person making the request. Streaks and deadlines break if the
 * server's date is used, so the client sends its zone in X-Timezone.
 */
@Component
public class UserClock {
    private final HttpServletRequest request;

    public UserClock(HttpServletRequest request) {
        this.request = request;
    }

    public LocalDate today() {
        return LocalDate.now(zone());
    }

    private ZoneId zone() {
        String header = request.getHeader("X-Timezone");
        if (header == null) return ZoneId.systemDefault();
        try {
            return ZoneId.of(header);
        } catch (DateTimeException e) {
            return ZoneId.systemDefault();
        }
    }
}
