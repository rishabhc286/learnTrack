package com.learntrack.skill;

import com.learntrack.auth.AuthUser;
import java.util.List;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/skills")
public class SkillController {
    private final SkillCatalog catalog;
    private final SkillGapService service;

    public SkillController(SkillCatalog catalog, SkillGapService service) {
        this.catalog = catalog;
        this.service = service;
    }

    @GetMapping("/roles")
    List<SkillCatalog.Role> roles() {
        return catalog.roles();
    }

    @GetMapping("/gap")
    SkillGapService.Analysis gap(@AuthenticationPrincipal AuthUser me, @RequestParam String role,
                                 @RequestParam(defaultValue = "10") int hoursPerWeek,
                                 @RequestParam(defaultValue = "12") int weeks) {
        return service.analyse(me.id(), role, Math.clamp(hoursPerWeek, 1, 80), Math.clamp(weeks, 1, 104));
    }
}
