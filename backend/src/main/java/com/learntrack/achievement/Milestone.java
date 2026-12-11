package com.learntrack.achievement;

import com.learntrack.analytics.AnalyticsService.Summary;
import java.util.function.ToLongFunction;

public enum Milestone {
    FIRST_SESSION("First session", "Log your first study session", 1, "sessions", Summary::sessionCount),
    STREAK_7("One week straight", "Study seven days in a row", 7, "days", Summary::longestStreak),
    STREAK_30("One month straight", "Study thirty days in a row", 30, "days", Summary::longestStreak),
    HOURS_10("Ten hours", "Log ten hours of study", 600, "minutes", Summary::totalMinutes),
    HOURS_100("Hundred hours", "Log one hundred hours of study", 6000, "minutes", Summary::totalMinutes),
    TOPICS_10("Ten topics", "Complete ten topics", 10, "topics", Summary::completedTopics),
    TOPICS_50("Fifty topics", "Complete fifty topics", 50, "topics", Summary::completedTopics),
    ROADMAP_1("End of the road", "Complete every topic in a roadmap", 1, "roadmaps", Summary::completedRoadmaps),
    GOALS_5("Five goals", "Reach five goals", 5, "goals", Summary::completedGoals);

    final String title;
    final String description;
    final long target;
    final String unit;
    private final ToLongFunction<Summary> measure;

    Milestone(String title, String description, long target, String unit, ToLongFunction<Summary> measure) {
        this.title = title;
        this.description = description;
        this.target = target;
        this.unit = unit;
        this.measure = measure;
    }

    long progress(Summary s) {
        return Math.min(target, measure.applyAsLong(s));
    }
}
