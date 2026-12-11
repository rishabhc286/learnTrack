package com.learntrack.achievement;

import java.time.Instant;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface AchievementRepository extends JpaRepository<Achievement, Achievement.Key> {
    List<Achievement> findByUserId(Long userId);

    /** Safe to repeat, and safe when two requests race to award the same milestone. */
    @Modifying
    @Query(value = "insert into achievements (user_id, code, awarded_at) values (:userId, :code, :at) on conflict do nothing",
            nativeQuery = true)
    void award(Long userId, String code, Instant at);
}
