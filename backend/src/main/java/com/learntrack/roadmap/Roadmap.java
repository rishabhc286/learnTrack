package com.learntrack.roadmap;

import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "roadmaps")
public class Roadmap {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(updatable = false)
    private Long userId;
    private String title;
    private String description;
    private LocalDate targetDate;
    private Instant createdAt = Instant.now();

    @OneToMany(mappedBy = "roadmap", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("orderIndex, id")
    private List<Subject> subjects = new ArrayList<>();

    protected Roadmap() {}

    public Roadmap(Long userId) {
        this.userId = userId;
    }

    public void edit(String title, String description, LocalDate targetDate) {
        this.title = title;
        this.description = description;
        this.targetDate = targetDate;
    }

    public Subject addSubject(String title) {
        int next = subjects.stream().mapToInt(Subject::getOrderIndex).max().orElse(-1) + 1;
        Subject subject = new Subject(this, title, next);
        subjects.add(subject);
        return subject;
    }

    public List<Topic> allTopics() {
        return subjects.stream().flatMap(s -> s.getTopics().stream()).toList();
    }

    public Long getId() { return id; }
    public Long getUserId() { return userId; }
    public String getTitle() { return title; }
    public String getDescription() { return description; }
    public LocalDate getTargetDate() { return targetDate; }
    public List<Subject> getSubjects() { return subjects; }
}
