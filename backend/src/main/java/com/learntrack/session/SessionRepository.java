package com.learntrack.session;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface SessionRepository extends JpaRepository<StudySession, Long> {
    String VIEW = """
            select new com.learntrack.session.SessionResponse(
                s.id, t.id, coalesce(t.title, s.topicTitle), r.id, r.title,
                s.date, s.startTime, s.endTime, s.durationMinutes, s.notes)
            from StudySession s
            left join Topic t on t.id = s.topicId
            left join t.subject sub
            left join sub.roadmap r
            """;

    record DayMinutes(LocalDate date, long minutes) {}

    record TopicMinutes(Long topicId, long minutes) {}

    Optional<StudySession> findByIdAndUserId(Long id, Long userId);

    @Query(VIEW + " where s.userId = :userId order by s.date desc, s.startTime desc")
    List<SessionResponse> view(Long userId);

    @Query(VIEW + " where s.id = :id")
    SessionResponse viewOne(Long id);

    @Query("""
            select new com.learntrack.session.SessionRepository$DayMinutes(s.date, sum(s.durationMinutes))
            from StudySession s where s.userId = :userId group by s.date order by s.date""")
    List<DayMinutes> minutesByDay(Long userId);

    @Query("""
            select new com.learntrack.session.SessionRepository$TopicMinutes(s.topicId, sum(s.durationMinutes))
            from StudySession s where s.userId = :userId and s.topicId is not null group by s.topicId""")
    List<TopicMinutes> minutesByTopic(Long userId);

    long countByUserId(Long userId);
}
