package com.learntrack.session;

import java.time.LocalDate;
import java.time.LocalTime;

public record SessionResponse(Long id, Long topicId, String topicTitle, Long roadmapId, String roadmapTitle,
                              LocalDate date, LocalTime startTime, LocalTime endTime, int durationMinutes, String notes) {}
