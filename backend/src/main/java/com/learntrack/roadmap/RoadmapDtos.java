package com.learntrack.roadmap;

import com.learntrack.common.Priority;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.LocalDate;
import java.util.List;

public final class RoadmapDtos {
    private RoadmapDtos() {}

    // --- requests ---

    /** Subjects are optional: templates and study plans send the whole tree so it is created in one transaction. */
    public record RoadmapRequest(
            @NotBlank(message = "Give the roadmap a title") @Size(max = 150) String title,
            @Size(max = 1000) String description,
            LocalDate targetDate,
            @Valid @Size(max = 50) List<@NotNull SubjectRequest> subjects) {}

    public record SubjectRequest(
            @NotBlank(message = "Give the subject a title") @Size(max = 150) String title,
            @Valid @Size(max = 100) List<@NotNull TopicRequest> topics) {}

    public record TopicRequest(
            @NotBlank(message = "Give the topic a title") @Size(max = 200) String title,
            Priority priority,
            LocalDate targetDate,
            @Valid @Size(max = 20) List<@NotNull ResourceRequest> resources) {}

    public record StatusRequest(@NotNull(message = "Status is required") TopicStatus status) {}

    /** The http(s) rule keeps javascript: links out of other people's browsers. */
    public record ResourceRequest(
            @NotBlank(message = "Give the resource a title") @Size(max = 200) String title,
            @Size(max = 1000) @Pattern(regexp = "^(https?://\\S+)?$", message = "Links must start with http:// or https://") String url,
            ResourceType type) {}

    // --- responses ---

    public record RoadmapResponse(Long id, String title, String description, LocalDate targetDate,
                                  long completedTopics, long totalTopics, int progressPercent,
                                  List<SubjectResponse> subjects) {
        static RoadmapResponse of(Roadmap r) {
            List<Topic> all = r.allTopics();
            long done = all.stream().filter(Topic::isCompleted).count();
            // Rounded down so 100% always means finished.
            int percent = all.isEmpty() ? 0 : (int) (done * 100 / all.size());
            return new RoadmapResponse(r.getId(), r.getTitle(), r.getDescription(), r.getTargetDate(), done, all.size(),
                    percent, r.getSubjects().stream().map(SubjectResponse::of).toList());
        }
    }

    public record SubjectResponse(Long id, String title, int orderIndex, List<TopicResponse> topics) {
        static SubjectResponse of(Subject s) {
            return new SubjectResponse(s.getId(), s.getTitle(), s.getOrderIndex(),
                    s.getTopics().stream().map(TopicResponse::of).toList());
        }
    }

    public record TopicResponse(Long id, String title, TopicStatus status, Priority priority, LocalDate targetDate,
                                LocalDate completedOn, List<ResourceResponse> resources) {
        static TopicResponse of(Topic t) {
            return new TopicResponse(t.getId(), t.getTitle(), t.getStatus(), t.getPriority(), t.getTargetDate(),
                    t.getCompletedOn(), t.getResources().stream().map(ResourceResponse::of).toList());
        }
    }

    public record ResourceResponse(Long id, String title, String url, ResourceType type) {
        static ResourceResponse of(LearningResource r) {
            return new ResourceResponse(r.getId(), r.getTitle(), r.getUrl(), r.getType());
        }
    }
}
