package com.learntrack.roadmap;

import com.learntrack.auth.AuthUser;
import com.learntrack.roadmap.RoadmapDtos.*;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
public class RoadmapController {
    private final RoadmapService service;

    public RoadmapController(RoadmapService service) {
        this.service = service;
    }

    @GetMapping("/roadmaps")
    List<RoadmapResponse> list(@AuthenticationPrincipal AuthUser me) {
        return service.list(me.id());
    }

    @PostMapping("/roadmaps")
    @ResponseStatus(HttpStatus.CREATED)
    RoadmapResponse create(@AuthenticationPrincipal AuthUser me, @Valid @RequestBody RoadmapRequest req) {
        return service.create(me.id(), req);
    }

    @GetMapping("/roadmaps/{id}")
    RoadmapResponse get(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) {
        return service.get(me.id(), id);
    }

    @PutMapping("/roadmaps/{id}")
    RoadmapResponse update(@AuthenticationPrincipal AuthUser me, @PathVariable Long id, @Valid @RequestBody RoadmapRequest req) {
        return service.update(me.id(), id, req);
    }

    @DeleteMapping("/roadmaps/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) {
        service.delete(me.id(), id);
    }

    @PostMapping("/roadmaps/{id}/subjects")
    @ResponseStatus(HttpStatus.CREATED)
    RoadmapResponse addSubject(@AuthenticationPrincipal AuthUser me, @PathVariable Long id, @Valid @RequestBody SubjectRequest req) {
        return service.addSubject(me.id(), id, req);
    }

    @PutMapping("/subjects/{id}")
    RoadmapResponse renameSubject(@AuthenticationPrincipal AuthUser me, @PathVariable Long id, @Valid @RequestBody SubjectRequest req) {
        return service.renameSubject(me.id(), id, req);
    }

    @DeleteMapping("/subjects/{id}")
    RoadmapResponse deleteSubject(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) {
        return service.deleteSubject(me.id(), id);
    }

    @PostMapping("/subjects/{id}/topics")
    @ResponseStatus(HttpStatus.CREATED)
    RoadmapResponse addTopic(@AuthenticationPrincipal AuthUser me, @PathVariable Long id, @Valid @RequestBody TopicRequest req) {
        return service.addTopic(me.id(), id, req);
    }

    @PutMapping("/topics/{id}")
    RoadmapResponse updateTopic(@AuthenticationPrincipal AuthUser me, @PathVariable Long id, @Valid @RequestBody TopicRequest req) {
        return service.updateTopic(me.id(), id, req);
    }

    @PatchMapping("/topics/{id}/status")
    RoadmapResponse changeStatus(@AuthenticationPrincipal AuthUser me, @PathVariable Long id, @Valid @RequestBody StatusRequest req) {
        return service.changeStatus(me.id(), id, req.status());
    }

    @DeleteMapping("/topics/{id}")
    RoadmapResponse deleteTopic(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) {
        return service.deleteTopic(me.id(), id);
    }

    @PostMapping("/topics/{id}/resources")
    @ResponseStatus(HttpStatus.CREATED)
    RoadmapResponse addResource(@AuthenticationPrincipal AuthUser me, @PathVariable Long id, @Valid @RequestBody ResourceRequest req) {
        return service.addResource(me.id(), id, req);
    }

    @DeleteMapping("/resources/{id}")
    RoadmapResponse deleteResource(@AuthenticationPrincipal AuthUser me, @PathVariable Long id) {
        return service.deleteResource(me.id(), id);
    }
}
