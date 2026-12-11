package com.learntrack;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.jayway.jsonpath.JsonPath;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

/** Drives the whole application through HTTP, as the frontend does. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ApiTest {
    private static final String ZONE = "Asia/Kolkata";

    @Autowired MockMvc mvc;
    private String token;
    private String email;
    private final LocalDate today = LocalDate.now(ZoneId.of(ZONE));

    @BeforeEach
    void signUp() throws Exception {
        email = UUID.randomUUID() + "@test.dev";
        token = register(email);
    }

    // --- accounts ---

    @Test
    void requestsWithoutAValidTokenAreRefused() throws Exception {
        mvc.perform(get("/api/v1/roadmaps")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/roadmaps").header("Authorization", "Bearer forged.token.here")).andExpect(status().isUnauthorized());
    }

    @Test
    void wrongPasswordIsRefusedAndEmailIgnoresCase() throws Exception {
        login(email, "not-the-password").andExpect(status().isUnauthorized()).andExpect(jsonPath("$.message").value("Email or password is incorrect"));
        login(email.toUpperCase(), "password-1").andExpect(status().isOk()).andExpect(jsonPath("$.token").isNotEmpty());
    }

    @Test
    void registrationIsValidated() throws Exception {
        mvc.perform(json(post("/api/v1/auth/register"), "{\"name\":\"\",\"email\":\"nope\",\"password\":\"short\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.name").exists())
                .andExpect(jsonPath("$.fields.email").exists())
                .andExpect(jsonPath("$.fields.password").exists());
        mvc.perform(json(post("/api/v1/auth/register"),
                "{\"name\":\"A\",\"email\":\"%s\",\"password\":\"password-1\"}".formatted(email))).andExpect(status().isConflict());
    }

    @Test
    void passwordCanBeChanged() throws Exception {
        send(put("/api/v1/users/me/password"), "{\"currentPassword\":\"wrong\",\"newPassword\":\"password-2\"}").andExpect(status().isBadRequest());
        send(put("/api/v1/users/me/password"), "{\"currentPassword\":\"password-1\",\"newPassword\":\"password-2\"}").andExpect(status().isNoContent());
        login(email, "password-2").andExpect(status().isOk());
    }

    // --- roadmaps ---

    @Test
    void roadmapIsCreatedWithItsWholeTreeAndEdited() throws Exception {
        String body = createRoadmap();
        assertThat((Integer) JsonPath.read(body, "$.totalTopics")).isEqualTo(2);
        int roadmap = JsonPath.read(body, "$.id");
        int subject = JsonPath.read(body, "$.subjects[0].id");
        int topic = JsonPath.read(body, "$.subjects[0].topics[0].id");
        assertThat((String) JsonPath.read(body, "$.subjects[0].topics[0].resources[0].url")).isEqualTo("https://example.com");

        send(patch("/api/v1/topics/" + topic + "/status"), "{\"status\":\"COMPLETED\"}")
                .andExpect(jsonPath("$.progressPercent").value(50))
                .andExpect(jsonPath("$.subjects[0].topics[0].completedOn").value(today.toString()));
        send(post("/api/v1/subjects/" + subject + "/topics"), "{\"title\":\"Generics\"}")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.subjects[0].topics[2].id").isNumber())
                .andExpect(jsonPath("$.subjects[0].topics[2].priority").value("MEDIUM"));
        send(put("/api/v1/topics/" + topic), "{\"title\":\"OOP in Java\",\"priority\":\"LOW\"}")
                .andExpect(jsonPath("$.subjects[0].topics[0].status").value("COMPLETED"));
        send(delete("/api/v1/topics/" + topic), null).andExpect(jsonPath("$.totalTopics").value(2));
        send(delete("/api/v1/subjects/" + subject), null).andExpect(jsonPath("$.subjects", empty()));
        send(delete("/api/v1/roadmaps/" + roadmap), null).andExpect(status().isNoContent());
        send(get("/api/v1/roadmaps/" + roadmap), null).andExpect(status().isNotFound());
    }

    @Test
    void scriptLinksAreRejected() throws Exception {
        int topic = JsonPath.read(createRoadmap(), "$.subjects[0].topics[0].id");
        send(post("/api/v1/topics/" + topic + "/resources"), "{\"title\":\"x\",\"url\":\"javascript:alert(1)\"}")
                .andExpect(status().isBadRequest());
    }

    @Test
    void oneUserCannotReachAnothersData() throws Exception {
        String body = createRoadmap();
        int roadmap = JsonPath.read(body, "$.id");
        int subject = JsonPath.read(body, "$.subjects[0].id");
        int topic = JsonPath.read(body, "$.subjects[0].topics[0].id");
        int resource = JsonPath.read(body, "$.subjects[0].topics[0].resources[0].id");
        int session = JsonPath.read(log(today, "09:00", "10:00", null).andReturn().getResponse().getContentAsString(), "$.id");
        int goal = JsonPath.read(send(post("/api/v1/goals"), "{\"title\":\"g\",\"progress\":0}").andReturn().getResponse().getContentAsString(), "$.id");

        token = register(UUID.randomUUID() + "@test.dev");
        send(get("/api/v1/roadmaps"), null).andExpect(jsonPath("$", empty()));
        send(get("/api/v1/roadmaps/" + roadmap), null).andExpect(status().isNotFound());
        for (String path : new String[] {"roadmaps/" + roadmap, "subjects/" + subject, "topics/" + topic,
                "resources/" + resource, "sessions/" + session, "goals/" + goal}) {
            send(delete("/api/v1/" + path), null).andExpect(status().isNotFound());
        }
        send(patch("/api/v1/topics/" + topic + "/status"), "{\"status\":\"COMPLETED\"}").andExpect(status().isNotFound());
        log(today, "09:00", "10:00", topic).andExpect(status().isNotFound());
    }

    // --- sessions ---

    @Test
    void sessionTimesAreChecked() throws Exception {
        log(today, "10:00", "09:00", null).andExpect(status().isBadRequest());
        log(today.plusDays(1), "09:00", "10:00", null).andExpect(status().isBadRequest());
        log(today, "09:00", "10:30", null).andExpect(jsonPath("$.durationMinutes").value(90));
    }

    @Test
    void timerSessionsAllowForPausesAndMidnight() throws Exception {
        String at = "{\"date\":\"" + today.minusDays(1) + "\",\"startTime\":\"%s\",\"endTime\":\"%s\",\"durationMinutes\":%d}";
        send(post("/api/v1/sessions"), at.formatted("09:00", "10:00", 40)).andExpect(jsonPath("$.durationMinutes").value(40));
        send(post("/api/v1/sessions"), at.formatted("23:30", "00:15", 45)).andExpect(jsonPath("$.durationMinutes").value(45));
        send(post("/api/v1/sessions"), at.formatted("09:00", "09:00", 1)).andExpect(status().isCreated());
        send(post("/api/v1/sessions"), at.formatted("09:00", "10:00", 90)).andExpect(status().isBadRequest());
    }

    @Test
    void sessionOutlivesItsTopic() throws Exception {
        int topic = JsonPath.read(createRoadmap(), "$.subjects[0].topics[0].id");
        log(today, "09:00", "10:00", topic).andExpect(jsonPath("$.roadmapTitle").value("Java"));
        send(delete("/api/v1/topics/" + topic), null).andExpect(status().isOk());
        send(get("/api/v1/sessions"), null)
                .andExpect(jsonPath("$[0].topicTitle").value("OOP"))
                .andExpect(jsonPath("$[0].topicId").value(nullValue()));
    }

    // --- progress ---

    @Test
    void summaryAndChartsAddUp() throws Exception {
        log(today, "00:00", "01:00", null);
        log(today.minusDays(1), "09:00", "09:30", null);
        log(today.minusDays(1), "11:00", "11:30", null);
        send(get("/api/v1/analytics/summary"), null)
                .andExpect(jsonPath("$.totalMinutes").value(120))
                .andExpect(jsonPath("$.todayMinutes").value(60))
                .andExpect(jsonPath("$.currentStreak").value(2));
        send(get("/api/v1/analytics/daily?days=3"), null)
                .andExpect(jsonPath("$[*].minutes", contains(0, 60, 60)));
        send(get("/api/v1/analytics/monthly"), null).andExpect(jsonPath("$", hasSize(6)));
    }

    @Test
    void milestonesAreAwardedOnce() throws Exception {
        send(get("/api/v1/achievements"), null).andExpect(jsonPath("$[0].awardedAt").value(nullValue()));
        log(today, "00:00", "00:30", null);
        log(today, "00:30", "01:00", null);
        send(get("/api/v1/achievements"), null)
                .andExpect(jsonPath("$[0].code").value("FIRST_SESSION"))
                .andExpect(jsonPath("$[0].awardedAt").isNotEmpty())
                .andExpect(jsonPath("$[1].awardedAt").value(nullValue()));
    }

    @Test
    void goalStatusFollowsProgress() throws Exception {
        send(post("/api/v1/goals"), "{\"title\":\"g\",\"progress\":40}").andExpect(jsonPath("$.status").value("IN_PROGRESS"));
        send(post("/api/v1/goals"), "{\"title\":\"g\",\"progress\":100}").andExpect(jsonPath("$.status").value("COMPLETED"));
        send(post("/api/v1/goals"), "{\"title\":\"g\",\"progress\":101}").andExpect(status().isBadRequest());
    }

    @Test
    void skillGapReflectsCompletedTopicsForTheChosenRole() throws Exception {
        int topic = JsonPath.read(send(post("/api/v1/roadmaps"),
                "{\"title\":\"Web\",\"subjects\":[{\"title\":\"s\",\"topics\":[{\"title\":\"JavaScript promises\"}]}]}")
                .andReturn().getResponse().getContentAsString(), "$.subjects[0].topics[0].id");
        send(patch("/api/v1/topics/" + topic + "/status"), "{\"status\":\"COMPLETED\"}");

        send(get("/api/v1/skills/gap?role=Frontend Developer&hoursPerWeek=5&weeks=4"), null)
                .andExpect(jsonPath("$.skills[?(@.skill=='JavaScript')].level", contains(1)))
                .andExpect(jsonPath("$.skills[?(@.skill=='React')].level", contains(0)))
                .andExpect(jsonPath("$.plan.hoursAvailable").value(20))
                .andExpect(jsonPath("$.plan.shortfallHours", greaterThan(0)))
                .andExpect(jsonPath("$.plan.unscheduled", not(empty())));
        // "Java" must not be credited for JavaScript.
        send(get("/api/v1/skills/gap?role=Java Backend Developer"), null)
                .andExpect(jsonPath("$.skills[?(@.skill=='Core Java')].level", contains(0)));
        send(get("/api/v1/skills/gap?role=Astronaut"), null).andExpect(status().isNotFound());
    }

    @Test
    void badInputNeverBecomesAServerError() throws Exception {
        send(post("/api/v1/goals"), "{not json").andExpect(status().isBadRequest());
        send(patch("/api/v1/topics/1/status"), "{\"status\":\"MAYBE\"}").andExpect(status().isBadRequest());
        send(get("/api/v1/roadmaps/abc"), null).andExpect(status().isBadRequest());
        send(get("/api/v1/nowhere"), null).andExpect(status().isNotFound());
        send(get("/api/v1/skills/gap"), null).andExpect(status().isBadRequest());
    }

    // --- helpers ---

    private String register(String address) throws Exception {
        String body = mvc.perform(json(post("/api/v1/auth/register"),
                        "{\"name\":\"Test\",\"email\":\"%s\",\"password\":\"password-1\"}".formatted(address)))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.token");
    }

    private ResultActions login(String address, String password) throws Exception {
        return mvc.perform(json(post("/api/v1/auth/login"), "{\"email\":\"%s\",\"password\":\"%s\"}".formatted(address, password)));
    }

    private String createRoadmap() throws Exception {
        return send(post("/api/v1/roadmaps"), """
                {"title":"Java","subjects":[{"title":"Core","topics":[
                  {"title":"OOP","priority":"HIGH","resources":[{"title":"Guide","url":"https://example.com","type":"ARTICLE"}]},
                  {"title":"Collections"}]}]}""")
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
    }

    private ResultActions log(LocalDate date, String start, String end, Integer topicId) throws Exception {
        return send(post("/api/v1/sessions"), "{\"date\":\"%s\",\"startTime\":\"%s\",\"endTime\":\"%s\",\"topicId\":%s}"
                .formatted(date, start, end, topicId));
    }

    private ResultActions send(MockHttpServletRequestBuilder request, String body) throws Exception {
        request.header("Authorization", "Bearer " + token).header("X-Timezone", ZONE);
        return mvc.perform(body == null ? request : json(request, body));
    }

    private static MockHttpServletRequestBuilder json(MockHttpServletRequestBuilder request, String body) {
        return request.contentType(MediaType.APPLICATION_JSON).content(body);
    }
}
