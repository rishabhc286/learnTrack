package com.learntrack.demo;

import com.learntrack.common.Priority;
import com.learntrack.goal.Goal;
import com.learntrack.goal.GoalRepository;
import com.learntrack.roadmap.*;
import com.learntrack.session.SessionRepository;
import com.learntrack.session.StudySession;
import com.learntrack.user.User;
import com.learntrack.user.UserRepository;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Random;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Creates demo@learntrack.dev, with twelve weeks of history, if it isn't there already. */
@Component
@ConditionalOnProperty("learntrack.seed-demo")
class DemoData implements ApplicationRunner {
    private static final Logger log = LoggerFactory.getLogger(DemoData.class);
    private static final String EMAIL = "demo@learntrack.dev";

    private final UserRepository users;
    private final PasswordEncoder encoder;
    private final RoadmapRepository roadmaps;
    private final SessionRepository sessions;
    private final GoalRepository goals;
    private final String configuredPassword;

    DemoData(UserRepository users, PasswordEncoder encoder, RoadmapRepository roadmaps, SessionRepository sessions,
             GoalRepository goals, @Value("${learntrack.demo-password}") String configuredPassword) {
        this.users = users;
        this.encoder = encoder;
        this.roadmaps = roadmaps;
        this.sessions = sessions;
        this.goals = goals;
        this.configuredPassword = configuredPassword;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (users.existsByEmail(EMAIL)) return;
        User user = new User("Ananya Rao", EMAIL, encoder.encode(choosePassword()));
        user.setTargetCareerRole("Java Backend Developer");
        Long id = users.save(user).getId();
        LocalDate today = LocalDate.now();

        Roadmap backend = new Roadmap(id);
        backend.edit("Java backend", "From core Java to a deployed Spring Boot service.", today.plusWeeks(9));
        Subject java = backend.addSubject("Core Java");
        done(java.addTopic("OOP, classes and interfaces", Priority.HIGH, null), today.minusDays(70));
        done(java.addTopic("Collections and generics", Priority.HIGH, null), today.minusDays(58));
        done(java.addTopic("Exception handling", Priority.MEDIUM, null), today.minusDays(51));
        Topic streams = java.addTopic("Streams and lambdas", Priority.HIGH, today.minusDays(2));
        streams.changeStatus(TopicStatus.IN_PROGRESS, today);
        streams.addResource("Dev.java: the Stream API", "https://dev.java/learn/api/streams/", ResourceType.DOCUMENTATION);
        Subject spring = backend.addSubject("Spring Boot");
        done(spring.addTopic("Dependency injection", Priority.HIGH, null), today.minusDays(33));
        done(spring.addTopic("REST controllers and validation", Priority.HIGH, null), today.minusDays(20));
        Topic security = spring.addTopic("Spring Security and JWT", Priority.HIGH, today.plusDays(4));
        security.changeStatus(TopicStatus.IN_PROGRESS, today);
        security.addResource("Spring Security reference", "https://docs.spring.io/spring-security/reference/", ResourceType.DOCUMENTATION);
        spring.addTopic("Testing with JUnit and Mockito", Priority.MEDIUM, today.plusDays(16));
        Subject data = backend.addSubject("Databases");
        done(data.addTopic("SQL joins and grouping", Priority.HIGH, null), today.minusDays(12));
        data.addTopic("PostgreSQL indexes", Priority.MEDIUM, today.plusDays(11));
        data.addTopic("JPA and Hibernate mapping", Priority.HIGH, today.plusDays(20));
        data.addTopic("Docker basics", Priority.LOW, null);

        Roadmap dsa = new Roadmap(id);
        dsa.edit("Data structures and algorithms", "Placement preparation, one pattern at a time.", today.plusWeeks(14));
        Subject linear = dsa.addSubject("Linear structures");
        done(linear.addTopic("Arrays and two pointers", Priority.HIGH, null), today.minusDays(45));
        done(linear.addTopic("Linked lists", Priority.MEDIUM, null), today.minusDays(28));
        Topic stacks = linear.addTopic("Stacks and queues", Priority.MEDIUM, today.plusDays(1));
        stacks.changeStatus(TopicStatus.IN_PROGRESS, today);
        Subject trees = dsa.addSubject("Trees and graphs");
        trees.addTopic("Binary search trees", Priority.HIGH, today.plusDays(9));
        trees.addTopic("BFS and DFS", Priority.HIGH, today.plusDays(23));
        trees.addTopic("Dynamic programming", Priority.HIGH, null);

        Roadmap os = new Roadmap(id);
        os.edit("Operating systems (semester 5)", null, today.plusWeeks(5));
        Subject unit1 = os.addSubject("Unit 1");
        done(unit1.addTopic("Processes and threads", Priority.MEDIUM, null), today.minusDays(15));
        Topic sched = unit1.addTopic("CPU scheduling", Priority.HIGH, today.plusDays(6));
        sched.changeStatus(TopicStatus.IN_PROGRESS, today);
        unit1.addTopic("Deadlocks", Priority.MEDIUM, today.plusDays(13));
        roadmaps.saveAllAndFlush(List.of(backend, dsa, os));

        history(id, today, List.of(streams, security, stacks, sched, data.getTopics().get(0), linear.getTopics().get(1)));

        goal(id, "Finish Spring Security before the mini project review", Priority.HIGH, 60, today.plusDays(8));
        goal(id, "Solve 60 array and linked list problems", Priority.MEDIUM, 75, today.plusDays(21));
        goal(id, "Clear the Oracle Java quiz", Priority.LOW, 100, today.minusDays(10));
    }

    private String choosePassword() {
        if (!configuredPassword.isBlank()) return configuredPassword;
        String generated = UUID.randomUUID().toString().substring(0, 13);
        log.warn("Demo account created: {} with password {}", EMAIL, generated);
        return generated;
    }

    private void history(Long userId, LocalDate today, List<Topic> topics) {
        Random random = new Random(36);
        String[] notes = {"Worked through the examples, redo the last two.", "Made notes, need more practice.", null, null,
                "Finally clicked after drawing it out.", "Revision before the lab.", null};
        for (int back = 84; back >= 0; back--) {
            LocalDate day = today.minusDays(back);
            boolean rested = back > 9 && random.nextInt(100) < (day.getDayOfWeek() == DayOfWeek.FRIDAY ? 55 : 28);
            if (rested) continue;
            int count = random.nextInt(100) < 45 ? 2 : 1;
            for (int i = 0; i < count; i++) {
                // Morning before college, then evening; today's are kept early so they are never in the future.
                int hour = back == 0 ? 6 + i : i == 0 ? (random.nextBoolean() ? 7 : 18) : 21;
                int minutes = back == 0 ? 45 : 35 + random.nextInt(6) * 15;
                LocalTime start = LocalTime.of(hour, random.nextInt(2) * (back == 0 ? 0 : 30));
                Topic topic = topics.get(random.nextInt(topics.size()));
                StudySession s = new StudySession(userId);
                s.edit(topic.getId(), topic.getTitle(), day, start, start.plusMinutes(minutes), minutes,
                        notes[random.nextInt(notes.length)]);
                sessions.save(s);
            }
        }
    }

    private void goal(Long userId, String title, Priority priority, int progress, LocalDate target) {
        Goal goal = new Goal(userId);
        goal.edit(title, null, priority, progress, target);
        goals.save(goal);
    }

    private static void done(Topic topic, LocalDate on) {
        topic.changeStatus(TopicStatus.COMPLETED, on);
    }
}
