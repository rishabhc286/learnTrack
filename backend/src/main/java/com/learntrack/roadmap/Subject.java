package com.learntrack.roadmap;

import com.learntrack.common.Priority;
import jakarta.persistence.*;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "subjects")
public class Subject {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "roadmap_id")
    private Roadmap roadmap;
    private String title;
    private int orderIndex;

    @OneToMany(mappedBy = "subject", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("id")
    private List<Topic> topics = new ArrayList<>();

    protected Subject() {}

    Subject(Roadmap roadmap, String title, int orderIndex) {
        this.roadmap = roadmap;
        this.title = title;
        this.orderIndex = orderIndex;
    }

    public Topic addTopic(String title, Priority priority, LocalDate targetDate) {
        Topic topic = new Topic(this);
        topic.edit(title, priority, targetDate);
        topics.add(topic);
        return topic;
    }

    public Long getId() { return id; }
    public Roadmap getRoadmap() { return roadmap; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public int getOrderIndex() { return orderIndex; }
    public List<Topic> getTopics() { return topics; }
}
