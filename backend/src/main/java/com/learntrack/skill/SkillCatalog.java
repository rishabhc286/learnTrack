package com.learntrack.skill;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.learntrack.common.ApiException;
import java.io.IOException;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

/** The roles and skills in skills.json. */
@Component
public class SkillCatalog {
    public record Link(String title, String url) {}

    public record Skill(int hoursPerLevel, List<String> keywords, List<String> topics, List<Link> resources) {}

    /** requires: skill name to level, 1 to 3. */
    public record Role(String name, String description, Map<String, Integer> requires) {}

    record Data(Map<String, Skill> skills, List<Role> roles) {}

    private final Data data;
    private final Map<String, Pattern> patterns;

    public SkillCatalog(ObjectMapper mapper) throws IOException {
        try (var in = new ClassPathResource("skills.json").getInputStream()) {
            data = mapper.readValue(in, Data.class);
        }
        patterns = data.skills().entrySet().stream()
                .collect(Collectors.toMap(Map.Entry::getKey, e -> wholeWords(e.getValue().keywords())));
    }

    public List<Role> roles() {
        return data.roles();
    }

    public Role role(String name) {
        return data.roles().stream().filter(r -> r.name().equalsIgnoreCase(name)).findFirst()
                .orElseThrow(() -> ApiException.notFound("Career role"));
    }

    public Skill skill(String name) {
        return data.skills().get(name);
    }

    /** Whole words only, so "Java" does not match "JavaScript". */
    public boolean covers(String skill, String text) {
        return patterns.get(skill).matcher(text).find();
    }

    private static Pattern wholeWords(List<String> keywords) {
        String any = keywords.stream().map(Pattern::quote).collect(Collectors.joining("|"));
        return Pattern.compile("(?<![\\w])(" + any + ")(?![\\w])", Pattern.CASE_INSENSITIVE);
    }
}
