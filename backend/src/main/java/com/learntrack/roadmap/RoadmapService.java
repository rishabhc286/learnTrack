package com.learntrack.roadmap;

import com.learntrack.achievement.AchievementService;
import com.learntrack.common.ApiException;
import com.learntrack.common.Text;
import com.learntrack.common.UserClock;
import com.learntrack.roadmap.RoadmapDtos.*;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** All edits below a roadmap return the whole roadmap, so the client never has to refetch. */
@Service
@Transactional
public class RoadmapService {
    private final RoadmapRepository roadmaps;
    private final AchievementService achievements;
    private final UserClock clock;

    public RoadmapService(RoadmapRepository roadmaps, AchievementService achievements, UserClock clock) {
        this.roadmaps = roadmaps;
        this.achievements = achievements;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<RoadmapResponse> list(Long userId) {
        return roadmaps.findByUserIdOrderById(userId).stream().map(RoadmapResponse::of).toList();
    }

    @Transactional(readOnly = true)
    public RoadmapResponse get(Long userId, Long id) {
        return RoadmapResponse.of(roadmap(userId, id));
    }

    public RoadmapResponse create(Long userId, RoadmapRequest req) {
        Roadmap roadmap = new Roadmap(userId);
        roadmap.edit(req.title().trim(), Text.clean(req.description()), req.targetDate());
        for (SubjectRequest s : orEmpty(req.subjects())) addSubject(roadmap, s);
        return saved(roadmap);
    }

    public RoadmapResponse update(Long userId, Long id, RoadmapRequest req) {
        Roadmap roadmap = roadmap(userId, id);
        roadmap.edit(req.title().trim(), Text.clean(req.description()), req.targetDate());
        return saved(roadmap);
    }

    public void delete(Long userId, Long id) {
        roadmaps.delete(roadmap(userId, id));
    }

    public RoadmapResponse addSubject(Long userId, Long roadmapId, SubjectRequest req) {
        Roadmap roadmap = roadmap(userId, roadmapId);
        addSubject(roadmap, req);
        return saved(roadmap);
    }

    public RoadmapResponse renameSubject(Long userId, Long id, SubjectRequest req) {
        Subject subject = subject(userId, id);
        subject.setTitle(req.title().trim());
        return saved(subject.getRoadmap());
    }

    public RoadmapResponse deleteSubject(Long userId, Long id) {
        Subject subject = subject(userId, id);
        Roadmap roadmap = subject.getRoadmap();
        roadmap.getSubjects().remove(subject);
        return saved(roadmap);
    }

    public RoadmapResponse addTopic(Long userId, Long subjectId, TopicRequest req) {
        Subject subject = subject(userId, subjectId);
        addTopic(subject, req);
        return saved(subject.getRoadmap());
    }

    public RoadmapResponse updateTopic(Long userId, Long id, TopicRequest req) {
        Topic topic = topic(userId, id);
        topic.edit(req.title().trim(), req.priority(), req.targetDate());
        return saved(topic.getSubject().getRoadmap());
    }

    public RoadmapResponse changeStatus(Long userId, Long id, TopicStatus status) {
        Topic topic = topic(userId, id);
        topic.changeStatus(status, clock.today());
        RoadmapResponse response = saved(topic.getSubject().getRoadmap());
        achievements.award(userId);
        return response;
    }

    public RoadmapResponse deleteTopic(Long userId, Long id) {
        Topic topic = topic(userId, id);
        Subject subject = topic.getSubject();
        subject.getTopics().remove(topic);
        return saved(subject.getRoadmap());
    }

    public RoadmapResponse addResource(Long userId, Long topicId, ResourceRequest req) {
        Topic topic = topic(userId, topicId);
        addResource(topic, req);
        return saved(topic.getSubject().getRoadmap());
    }

    public RoadmapResponse deleteResource(Long userId, Long id) {
        LearningResource resource = roadmaps.findResource(id, userId).orElseThrow(() -> ApiException.notFound("Resource"));
        Topic topic = resource.getTopic();
        topic.getResources().remove(resource);
        return saved(topic.getSubject().getRoadmap());
    }

    private void addSubject(Roadmap roadmap, SubjectRequest req) {
        Subject subject = roadmap.addSubject(req.title().trim());
        for (TopicRequest t : orEmpty(req.topics())) addTopic(subject, t);
    }

    private void addTopic(Subject subject, TopicRequest req) {
        Topic topic = subject.addTopic(req.title().trim(), req.priority(), req.targetDate());
        for (ResourceRequest r : orEmpty(req.resources())) addResource(topic, r);
    }

    private void addResource(Topic topic, ResourceRequest req) {
        topic.addResource(req.title().trim(), Text.clean(req.url()), req.type());
    }

    /** Flushes first so new rows have their ids in the response. */
    private RoadmapResponse saved(Roadmap roadmap) {
        return RoadmapResponse.of(roadmaps.saveAndFlush(roadmap));
    }

    private Roadmap roadmap(Long userId, Long id) {
        return roadmaps.findByIdAndUserId(id, userId).orElseThrow(() -> ApiException.notFound("Roadmap"));
    }

    private Subject subject(Long userId, Long id) {
        return roadmaps.findSubject(id, userId).orElseThrow(() -> ApiException.notFound("Subject"));
    }

    private Topic topic(Long userId, Long id) {
        return roadmaps.findTopic(id, userId).orElseThrow(() -> ApiException.notFound("Topic"));
    }

    private static <T> List<T> orEmpty(List<T> list) {
        return list == null ? List.of() : list;
    }
}
