package com.learntrack.roadmap;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

/** Every lookup takes the owner's id, so one user can never reach another's data. */
public interface RoadmapRepository extends JpaRepository<Roadmap, Long> {
    List<Roadmap> findByUserIdOrderById(Long userId);

    Optional<Roadmap> findByIdAndUserId(Long id, Long userId);

    @Query("select s from Subject s where s.id = :id and s.roadmap.userId = :userId")
    Optional<Subject> findSubject(Long id, Long userId);

    @Query("select t from Topic t where t.id = :id and t.subject.roadmap.userId = :userId")
    Optional<Topic> findTopic(Long id, Long userId);

    @Query("select r from LearningResource r where r.id = :id and r.topic.subject.roadmap.userId = :userId")
    Optional<LearningResource> findResource(Long id, Long userId);
}
