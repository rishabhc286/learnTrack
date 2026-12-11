package com.learntrack.roadmap;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "resources")
public class LearningResource {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "topic_id")
    private Topic topic;
    private String title;
    private String url;
    @Enumerated(EnumType.STRING)
    @JdbcTypeCode(SqlTypes.VARCHAR)
    private ResourceType type;

    protected LearningResource() {}

    LearningResource(Topic topic, String title, String url, ResourceType type) {
        this.topic = topic;
        this.title = title;
        this.url = url;
        this.type = type == null ? ResourceType.OTHER : type;
    }

    public Long getId() { return id; }
    public Topic getTopic() { return topic; }
    public String getTitle() { return title; }
    public String getUrl() { return url; }
    public ResourceType getType() { return type; }
}
