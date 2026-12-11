package com.learntrack.achievement;

import jakarta.persistence.*;
import java.io.Serializable;
import java.time.Instant;

@Entity
@Table(name = "achievements")
@IdClass(Achievement.Key.class)
public class Achievement {
    public record Key(Long userId, String code) implements Serializable {}

    @Id
    private Long userId;
    @Id
    private String code;
    private Instant awardedAt;

    protected Achievement() {}

    public String getCode() { return code; }
    public Instant getAwardedAt() { return awardedAt; }
}
