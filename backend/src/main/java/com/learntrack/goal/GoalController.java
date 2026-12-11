package com.learntrack.goal;

import com.learntrack.achievement.AchievementService;
import com.learntrack.auth.AuthUser;
import com.learntrack.common.ApiException;
import com.learntrack.common.Priority;
import com.learntrack.common.Text;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.LocalDate;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/goals")
public class GoalController {
    public record GoalRequest(
            @NotBlank(message = "Give the goal a title") @Size(max = 200) String title,
            @Size(max = 1000) String description,
            Priority priority,
            @Min(0) @Max(100) int progress,
            LocalDate targetDate) {}

    public record GoalResponse(Long id, String title, String description, Priority priority, int progress,
                               String status, LocalDate targetDate) {
        static GoalResponse of(Goal g) {
            return new GoalResponse(g.getId(), g.getTitle(), g.getDescription(), g.getPriority(), g.getProgress(),
                    g.getStatus(), g.getTargetDate());
        }
    }

    private final GoalRepository goals;
    private final AchievementService achievements;

    public GoalController(GoalRepository goals, AchievementService achievements) {
        this.goals = goals;
        this.achievements = achievements;
    }

    @GetMapping
    List<GoalResponse> list(@AuthenticationPrincipal AuthUser me) {
        return goals.findByUserIdOrderByCreatedAtDesc(me.id()).stream().map(GoalResponse::of).toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    GoalResponse create(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody GoalRequest req) {
        return save(me, new Goal(me.id()), req);
    }

    @PutMapping("/{id}")
    GoalResponse update(@AuthenticationPrincipal AuthUser me, @PathVariable Long id, @Valid @RequestBody GoalRequest req) {
        return save(me, find(me, id), req);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) {
        goals.delete(find(me, id));
    }

    private GoalResponse save(AuthUser me, Goal goal, GoalRequest req) {
        goal.edit(req.title().trim(), Text.clean(req.description()),
                req.priority() == null ? Priority.MEDIUM : req.priority(), req.progress(), req.targetDate());
        Goal saved = goals.save(goal);
        achievements.award(me.id());
        return GoalResponse.of(saved);
    }

    private Goal find(AuthUser me, Long id) {
        return goals.findByIdAndUserId(id, me.id()).orElseThrow(() -> ApiException.notFound("Goal"));
    }
}
