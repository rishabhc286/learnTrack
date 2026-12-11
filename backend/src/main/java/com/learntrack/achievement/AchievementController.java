package com.learntrack.achievement;

import com.learntrack.auth.AuthUser;
import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/achievements")
public class AchievementController {
    private final AchievementService service;

    public AchievementController(AchievementService service) {
        this.service = service;
    }

    @GetMapping
    List<AchievementService.AchievementResponse> list(@AuthenticationPrincipal AuthUser me) {
        return service.list(me.id());
    }
}
