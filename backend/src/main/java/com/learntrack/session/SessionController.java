package com.learntrack.session;

import com.learntrack.achievement.AchievementService;
import com.learntrack.auth.AuthUser;
import com.learntrack.common.ApiException;
import com.learntrack.common.Text;
import com.learntrack.common.UserClock;
import com.learntrack.roadmap.RoadmapRepository;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/sessions")
public class SessionController {
    /**
     * durationMinutes is only sent by the timer, which knows about pauses. It may be shorter
     * than the span from start to end, and it lets a session run past midnight.
     */
    public record SessionRequest(
            Long topicId,
            @NotNull(message = "Pick a date") LocalDate date,
            @NotNull(message = "Enter a start time") LocalTime startTime,
            @NotNull(message = "Enter an end time") LocalTime endTime,
            Integer durationMinutes,
            @Size(max = 2000) String notes) {}

    private final SessionRepository sessions;
    private final RoadmapRepository roadmaps;
    private final AchievementService achievements;
    private final UserClock clock;

    public SessionController(SessionRepository sessions, RoadmapRepository roadmaps,
                             AchievementService achievements, UserClock clock) {
        this.sessions = sessions;
        this.roadmaps = roadmaps;
        this.achievements = achievements;
        this.clock = clock;
    }

    @GetMapping
    List<SessionResponse> list(@AuthenticationPrincipal AuthUser me) {
        return sessions.view(me.id());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    SessionResponse create(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody SessionRequest req) {
        return save(me, new StudySession(me.id()), req);
    }

    @PutMapping("/{id}")
    SessionResponse update(@AuthenticationPrincipal AuthUser me, @PathVariable Long id, @Valid @RequestBody SessionRequest req) {
        return save(me, find(me, id), req);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) {
        sessions.delete(find(me, id));
    }

    private SessionResponse save(AuthUser me, StudySession session, SessionRequest req) {
        if (req.date().isAfter(clock.today())) {
            throw ApiException.badRequest("You can't log a session in the future");
        }
        // With no topic chosen, an edit keeps the remembered title of one that was deleted.
        String title = session.getTopicId() == null ? session.getTopicTitle() : null;
        if (req.topicId() != null) {
            title = roadmaps.findTopic(req.topicId(), me.id())
                    .orElseThrow(() -> ApiException.notFound("Topic")).getTitle();
        }
        session.edit(req.topicId(), title, req.date(), req.startTime(), req.endTime(), minutes(req), Text.clean(req.notes()));
        StudySession saved = sessions.save(session);
        achievements.award(me.id());
        return sessions.viewOne(saved.getId());
    }

    private static int minutes(SessionRequest req) {
        int span = (int) Duration.between(req.startTime(), req.endTime()).toMinutes();
        if (req.durationMinutes() == null) {
            if (span <= 0) throw ApiException.badRequest("End time must be after start time");
            return span;
        }
        if (span < 0) span += 24 * 60;
        // One spare minute: the timer rounds to whole minutes.
        if (req.durationMinutes() < 1 || req.durationMinutes() > span + 1) {
            throw ApiException.badRequest("Duration doesn't fit between the start and end times");
        }
        return req.durationMinutes();
    }

    private StudySession find(AuthUser me, Long id) {
        return sessions.findByIdAndUserId(id, me.id()).orElseThrow(() -> ApiException.notFound("Session"));
    }
}
