package com.learntrack.analytics;

import com.learntrack.common.UserClock;
import com.learntrack.goal.GoalRepository;
import com.learntrack.roadmap.Roadmap;
import com.learntrack.roadmap.RoadmapRepository;
import com.learntrack.roadmap.Topic;
import com.learntrack.roadmap.TopicStatus;
import com.learntrack.session.SessionRepository;
import com.learntrack.session.SessionRepository.DayMinutes;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.temporal.TemporalAdjusters;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import java.util.stream.IntStream;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional(readOnly = true)
public class AnalyticsService {
    public record Summary(long totalMinutes, long sessionCount, long todayMinutes, long weekMinutes, long lastWeekMinutes,
                          int currentStreak, int longestStreak,
                          long totalTopics, long completedTopics, long inProgressTopics,
                          long activeRoadmaps, long completedRoadmaps, long completedGoals) {}

    public record Day(LocalDate date, long minutes) {}

    public record Month(YearMonth month, long minutes) {}

    private final SessionRepository sessions;
    private final RoadmapRepository roadmaps;
    private final GoalRepository goals;
    private final UserClock clock;

    public AnalyticsService(SessionRepository sessions, RoadmapRepository roadmaps, GoalRepository goals, UserClock clock) {
        this.sessions = sessions;
        this.roadmaps = roadmaps;
        this.goals = goals;
        this.clock = clock;
    }

    public Summary summary(Long userId) {
        LocalDate today = clock.today();
        LocalDate monday = today.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        List<DayMinutes> days = sessions.minutesByDay(userId);
        Streaks streaks = Streaks.of(days.stream().map(DayMinutes::date).toList(), today);

        List<Roadmap> maps = roadmaps.findByUserIdOrderById(userId);
        List<Topic> topics = maps.stream().flatMap(r -> r.allTopics().stream()).toList();
        long finished = maps.stream()
                .filter(r -> !r.allTopics().isEmpty() && r.allTopics().stream().allMatch(Topic::isCompleted)).count();

        return new Summary(
                days.stream().mapToLong(DayMinutes::minutes).sum(),
                sessions.countByUserId(userId),
                between(days, today, today),
                between(days, monday, monday.plusDays(6)),
                between(days, monday.minusDays(7), monday.minusDays(1)),
                streaks.current(), streaks.longest(),
                topics.size(),
                topics.stream().filter(Topic::isCompleted).count(),
                topics.stream().filter(t -> t.getStatus() == TopicStatus.IN_PROGRESS).count(),
                maps.size() - finished, finished,
                goals.countByUserIdAndProgress(userId, 100));
    }

    /** One entry per day, oldest first, ending today. */
    public List<Day> daily(Long userId, int count) {
        LocalDate today = clock.today();
        Map<LocalDate, Long> minutes = sessions.minutesByDay(userId).stream()
                .collect(Collectors.toMap(DayMinutes::date, DayMinutes::minutes));
        return IntStream.range(0, count)
                .mapToObj(i -> today.minusDays(count - 1L - i))
                .map(d -> new Day(d, minutes.getOrDefault(d, 0L)))
                .toList();
    }

    /** One entry per month, oldest first, ending with this month. */
    public List<Month> monthly(Long userId, int count) {
        YearMonth now = YearMonth.from(clock.today());
        Map<YearMonth, Long> minutes = sessions.minutesByDay(userId).stream()
                .collect(Collectors.groupingBy(d -> YearMonth.from(d.date()), Collectors.summingLong(DayMinutes::minutes)));
        return IntStream.range(0, count)
                .mapToObj(i -> now.minusMonths(count - 1L - i))
                .map(m -> new Month(m, minutes.getOrDefault(m, 0L)))
                .toList();
    }

    private static long between(List<DayMinutes> days, LocalDate from, LocalDate to) {
        return days.stream().filter(d -> !d.date().isBefore(from) && !d.date().isAfter(to))
                .mapToLong(DayMinutes::minutes).sum();
    }
}
