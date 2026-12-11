package com.learntrack.roadmap;

import com.learntrack.common.Priority;
import jakarta.persistence.*;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "topics")
public class Topic {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "subject_id")
    private Subject subject;
    private String title;
    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    private TopicStatus status = TopicStatus.NOT_STARTED;
    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    private Priority priority;
    private LocalDate targetDate;
    private LocalDate completedOn;

    @OneToMany(mappedBy = "topic", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("id")
    private List<LearningResource> resources = new ArrayList<>();

    protected Topic() {}

    Topic(Subject subject) {
        this.subject = subject;
    }

    public void edit(String title, Priority priority, LocalDate targetDate) {
        this.title = title;
        this.priority = priority == null ? Priority.MEDIUM : priority;
        this.targetDate = targetDate;
    }

    public void changeStatus(TopicStatus status, LocalDate today) {
        if (status == TopicStatus.COMPLETED) {
            if (completedOn == null) completedOn = today;
        } else {
            completedOn = null;
        }
        this.status = status;
    }

    public LearningResource addResource(String title, String url, ResourceType type) {
        LearningResource resource = new LearningResource(this, title, url, type);
        resources.add(resource);
        return resource;
    }

    public boolean isCompleted() { return status == TopicStatus.COMPLETED; }
    public Long getId() { return id; }
    public Subject getSubject() { return subject; }
    public String getTitle() { return title; }
    public TopicStatus getStatus() { return status; }
    public Priority getPriority() { return priority; }
    public LocalDate getTargetDate() { return targetDate; }
    public LocalDate getCompletedOn() { return completedOn; }
    public List<LearningResource> getResources() { return resources; }
}
