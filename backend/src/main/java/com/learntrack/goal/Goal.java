package com.learntrack.goal;

import com.learntrack.common.Priority;
import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "goals")
public class Goal {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(updatable = false)
    private Long userId;
    private String title;
    private String description;
    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    private Priority priority;
    private int progress;
    private LocalDate targetDate;
    private Instant createdAt = Instant.now();

    protected Goal() {}

    public Goal(Long userId) {
        this.userId = userId;
    }

    public void edit(String title, String description, Priority priority, int progress, LocalDate targetDate) {
        this.title = title;
        this.description = description;
        this.priority = priority;
        this.progress = progress;
        this.targetDate = targetDate;
    }

    /** Derived from progress, so the two can never disagree. */
    public String getStatus() {
        return progress >= 100 ? "COMPLETED" : progress > 0 ? "IN_PROGRESS" : "NOT_STARTED";
    }

    public Long getId() { return id; }
    public String getTitle() { return title; }
    public String getDescription() { return description; }
    public Priority getPriority() { return priority; }
    public int getProgress() { return progress; }
    public LocalDate getTargetDate() { return targetDate; }
}
