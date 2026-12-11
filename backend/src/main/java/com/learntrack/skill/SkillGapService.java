package com.learntrack.skill;

import com.learntrack.roadmap.Roadmap;
import com.learntrack.roadmap.RoadmapRepository;
import com.learntrack.roadmap.Topic;
import com.learntrack.roadmap.TopicStatus;
import com.learntrack.session.SessionRepository;
import com.learntrack.session.SessionRepository.TopicMinutes;
import com.learntrack.skill.SkillCatalog.*;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Compares what someone has studied with what a role asks for. It is a set of rules, not a model:
 * each completed topic that mentions a skill is worth a point, a topic in progress half a point,
 * and every four hours logged on those topics another. Points, rounded down, are the level (0 to 3).
 */
@Service
@Transactional(readOnly = true)
public class SkillGapService {
    private static final int MAX_LEVEL = 3;
    private static final double MINUTES_PER_POINT = 4 * 60;

    public record Assessment(String skill, int level, int required, int gap, int hoursToClose,
                             List<String> completedTopics, int minutesStudied,
                             List<String> suggestedTopics, List<Link> resources) {}

    public record PlanStep(String skill, int firstWeek, int lastWeek, int hours) {}

    /** unscheduled: skills there was no room for; shortfallHours: how much more time they would take. */
    public record Plan(List<PlanStep> steps, List<String> unscheduled, int hoursNeeded, int hoursAvailable, int shortfallHours) {}

    public record Analysis(String role, String description, List<Assessment> skills, Plan plan) {}

    private record Studied(String text, Topic topic, long minutes) {}

    private final SkillCatalog catalog;
    private final RoadmapRepository roadmaps;
    private final SessionRepository sessions;

    public SkillGapService(SkillCatalog catalog, RoadmapRepository roadmaps, SessionRepository sessions) {
        this.catalog = catalog;
        this.roadmaps = roadmaps;
        this.sessions = sessions;
    }

    public Analysis analyse(Long userId, String roleName, int hoursPerWeek, int weeks) {
        Role role = catalog.role(roleName);
        List<Studied> studied = studied(userId);
        List<Assessment> skills = role.requires().entrySet().stream()
                .map(e -> assess(e.getKey(), e.getValue(), studied))
                .sorted(Comparator.comparingInt(Assessment::gap).reversed()
                        .thenComparing(Comparator.comparingInt(Assessment::required).reversed())
                        .thenComparing(Assessment::skill))
                .toList();
        return new Analysis(role.name(), role.description(), skills, plan(skills, hoursPerWeek, weeks));
    }

    private Assessment assess(String name, int required, List<Studied> studied) {
        Skill skill = catalog.skill(name);
        List<Studied> relevant = studied.stream().filter(s -> catalog.covers(name, s.text())).toList();
        double points = 0;
        long minutes = 0;
        List<String> completed = new ArrayList<>();
        for (Studied s : relevant) {
            minutes += s.minutes();
            if (s.topic().isCompleted()) {
                points += 1;
                completed.add(s.topic().getTitle());
            } else if (s.topic().getStatus() == TopicStatus.IN_PROGRESS) {
                points += 0.5;
            }
        }
        points += minutes / MINUTES_PER_POINT;
        int level = (int) Math.min(MAX_LEVEL, points);
        int gap = Math.max(0, required - level);
        return new Assessment(name, level, required, gap, gap * skill.hoursPerLevel(), completed, (int) minutes,
                skill.topics(), skill.resources());
    }

    private static Plan plan(List<Assessment> skills, int hoursPerWeek, int weeks) {
        int needed = skills.stream().mapToInt(Assessment::hoursToClose).sum();
        int available = hoursPerWeek * weeks;
        List<PlanStep> steps = new ArrayList<>();
        List<String> unscheduled = new ArrayList<>();
        int used = 0; // hours
        for (Assessment a : skills) {
            if (a.gap() == 0) continue;
            int hours = Math.min(a.hoursToClose(), available - used);
            if (hours <= 0) {
                unscheduled.add(a.skill());
                continue;
            }
            int first = used / hoursPerWeek + 1;
            used += hours;
            int last = (used - 1) / hoursPerWeek + 1;
            steps.add(new PlanStep(a.skill(), first, last, hours));
        }
        return new Plan(steps, unscheduled, needed, available, Math.max(0, needed - available));
    }

    private List<Studied> studied(Long userId) {
        Map<Long, Long> minutes = sessions.minutesByTopic(userId).stream()
                .collect(Collectors.toMap(TopicMinutes::topicId, TopicMinutes::minutes));
        List<Studied> all = new ArrayList<>();
        for (Roadmap r : roadmaps.findByUserIdOrderById(userId)) {
            for (Topic t : r.allTopics()) {
                all.add(new Studied(t.getTitle(), t, minutes.getOrDefault(t.getId(), 0L)));
            }
        }
        return all;
    }
}
