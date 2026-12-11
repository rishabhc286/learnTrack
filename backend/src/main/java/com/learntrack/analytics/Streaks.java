package com.learntrack.analytics;

import java.time.LocalDate;
import java.util.Collection;
import java.util.TreeSet;

/** Runs of consecutive study days. */
public record Streaks(int current, int longest) {
    /** A streak still counts as current if the last study day was yesterday. */
    public static Streaks of(Collection<LocalDate> days, LocalDate today) {
        int run = 0, longest = 0;
        LocalDate last = null;
        for (LocalDate day : new TreeSet<>(days)) {
            run = last != null && day.equals(last.plusDays(1)) ? run + 1 : 1;
            longest = Math.max(longest, run);
            last = day;
        }
        boolean alive = last != null && !last.isBefore(today.minusDays(1));
        return new Streaks(alive ? run : 0, longest);
    }
}
