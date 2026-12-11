package com.learntrack;

import static org.assertj.core.api.Assertions.assertThat;

import com.learntrack.analytics.Streaks;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;

class StreaksTest {
    private final LocalDate today = LocalDate.of(2026, 3, 2);

    @Test
    void noSessionsMeansNoStreak() {
        assertThat(Streaks.of(List.of(), today)).isEqualTo(new Streaks(0, 0));
    }

    @Test
    void countsAcrossAMonthBoundary() {
        assertThat(Streaks.of(List.of(today, today.minusDays(1), today.minusDays(2)), today)).isEqualTo(new Streaks(3, 3));
    }

    @Test
    void survivesUntilTheEndOfTheNextDay() {
        assertThat(Streaks.of(List.of(today.minusDays(1), today.minusDays(2)), today).current()).isEqualTo(2);
        assertThat(Streaks.of(List.of(today.minusDays(2), today.minusDays(3)), today)).isEqualTo(new Streaks(0, 2));
    }

    @Test
    void longestIsKeptAfterAGap() {
        assertThat(Streaks.of(List.of(today, today.minusDays(5), today.minusDays(6), today.minusDays(7)), today))
                .isEqualTo(new Streaks(1, 3));
    }
}
