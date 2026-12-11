package com.learntrack.session;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalTime;

@Entity
@Table(name = "study_sessions")
public class StudySession {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(updatable = false)
    private Long userId;
    private Long topicId;
    private String topicTitle;
    @Column(name = "session_date")
    private LocalDate date;
    private LocalTime startTime;
    private LocalTime endTime;
    private int durationMinutes;
    private String notes;

    protected StudySession() {}

    public StudySession(Long userId) {
        this.userId = userId;
    }

    public void edit(Long topicId, String topicTitle, LocalDate date, LocalTime start, LocalTime end, int minutes, String notes) {
        this.topicId = topicId;
        this.topicTitle = topicTitle;
        this.date = date;
        this.startTime = start;
        this.endTime = end;
        this.durationMinutes = minutes;
        this.notes = notes;
    }

    public Long getId() { return id; }
    public Long getTopicId() { return topicId; }
    public String getTopicTitle() { return topicTitle; }
}
