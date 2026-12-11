package com.learntrack.analytics;

import com.learntrack.auth.AuthUser;
import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/analytics")
public class AnalyticsController {
    private final AnalyticsService service;

    public AnalyticsController(AnalyticsService service) {
        this.service = service;
    }

    @GetMapping("/summary")
    AnalyticsService.Summary summary(@AuthenticationPrincipal AuthUser me) {
        return service.summary(me.id());
    }

    @GetMapping("/daily")
    List<AnalyticsService.Day> daily(@AuthenticationPrincipal AuthUser me, @RequestParam(defaultValue = "84") int days) {
        return service.daily(me.id(), Math.clamp(days, 1, 371));
    }

    @GetMapping("/monthly")
    List<AnalyticsService.Month> monthly(@AuthenticationPrincipal AuthUser me, @RequestParam(defaultValue = "6") int months) {
        return service.monthly(me.id(), Math.clamp(months, 1, 24));
    }
}
