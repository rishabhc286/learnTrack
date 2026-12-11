package com.learntrack.achievement;

import com.learntrack.analytics.AnalyticsService;
import com.learntrack.analytics.AnalyticsService.Summary;
import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class AchievementService {
    public record AchievementResponse(String code, String title, String description, long progress, long target,
                                      String unit, Instant awardedAt) {}

    private final AchievementRepository achievements;
    private final AnalyticsService analytics;

    public AchievementService(AchievementRepository achievements, AnalyticsService analytics) {
        this.achievements = achievements;
        this.analytics = analytics;
    }

    /** Records any milestone newly reached. Once awarded, a milestone is never taken back. */
    public void award(Long userId) {
        Map<String, Instant> held = held(userId);
        Summary summary = analytics.summary(userId);
        for (Milestone m : Milestone.values()) {
            if (!held.containsKey(m.name()) && m.progress(summary) >= m.target) {
                achievements.award(userId, m.name(), Instant.now());
            }
        }
    }

    /** Awards first, so a streak or total that came true without a save is never shown as unearned. */
    public List<AchievementResponse> list(Long userId) {
        award(userId);
        Map<String, Instant> held = held(userId);
        Summary summary = analytics.summary(userId);
        return Arrays.stream(Milestone.values())
                .map(m -> new AchievementResponse(m.name(), m.title, m.description,
                        held.containsKey(m.name()) ? m.target : m.progress(summary), m.target, m.unit, held.get(m.name())))
                .toList();
    }

    private Map<String, Instant> held(Long userId) {
        return achievements.findByUserId(userId).stream()
                .collect(Collectors.toMap(Achievement::getCode, Achievement::getAwardedAt));
    }
}
