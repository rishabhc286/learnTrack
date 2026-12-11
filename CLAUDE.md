# LearnTrack

A study tracker for students: roadmaps of topics, a study timer and log, goals, progress, and a skill-gap check against career roles. College mini project (BCSJ 0962, Team 36).

## Working agreement

- **Do not use Docker yet.** No starting Docker, no Dockerfile, no compose file, until the user says so. PostgreSQL in Docker is planned; the backend is already configured for PostgreSQL, so that step should need only a database and environment variables.
- Ports 5432, 5433 (two PostgreSQL servers) and 8080 (Apache) are in use on the user's machine by other things. Leave them alone. The API runs on **8081**.

## Commands

```bash
# API, from backend/ (H2 file database in backend/data, demo account)
mvn spring-boot:run "-Dspring-boot.run.profiles=local"
mvn test

# Web app, from frontend/ (http://localhost:5173, proxies /api to 8081)
npm install
npm run dev
npm test
npm run build
```

Demo account, `local` profile only: `demo@learntrack.dev`. Its password is `DEMO_PASSWORD`, or random and printed in the log on first start. Never commit a password, even a sample: GitGuardian fails the check. To reset the account, stop the API and delete `backend/data`.

## Layout

- `backend/`: Spring Boot 3.5, Java 21, Maven. Packages by feature under `com.learntrack`.
- `frontend/`: React 18, Vite 7, React Router 7, plain CSS. No TypeScript, no Tailwind, no chart library.

## Backend rules

- **Ownership:** every lookup takes the signed-in user's id (`findByIdAndUserId`, `findTopic(id, userId)`). Someone else's row is a 404. `ApiTest.oneUserCannotReachAnothersData` guards this; extend it for new resources.
- **Schema** changes are new Flyway files in `resources/db/migration`; Hibernate only validates. Never edit a migration that has been applied. SQL must run on both PostgreSQL and H2 in PostgreSQL mode.
- **"Today"** comes from `UserClock` (the client's `X-Timezone` header), never `LocalDate.now()`.
- **Errors** are `{"message", "fields"}`. Throw `ApiException` for anything the user should read.
- Edits below a roadmap (subjects, topics, resources) return the whole roadmap.
- Goal status is derived from progress. A session keeps its topic's title so it outlives the topic.
- Resource links must be http(s): this blocks `javascript:` URLs.
- No Lombok. Enums need `@JdbcTypeCode(SqlTypes.VARCHAR)` or validation fails on H2.
- Skill gap (`skill/`, data in `resources/skills.json`) is a set of rules, not AI. Don't label it AI in the interface.

## Frontend rules

- `context/StudyContext` owns the roadmaps, the timer and the session dialog. After changing sessions or goals call `announceChange()`; every `useApi` reloads.
- Use the helpers in `lib/format.js` for dates. API dates are `YYYY-MM-DD` in local time; `new Date('2026-01-02')` and `toISOString()` both shift days in India.
- The timer stores timestamps, not a counter, so it survives reloads.
- Never show sample data as if it were the user's (the demo build says so in its notice), and never report success when a request failed.

## Demo build (Vercel)

`learntrack-lyart.vercel.app` deploys `main` with `frontend/vercel.json`, which runs `npm run build:demo`: no sign-in, no API, sample data kept in the visitor's browser. `frontend/src/demo/server.js` stands in for the API, so **change it along with any API change**. `src/demo/skills.json` is a copy of the backend's; a test checks they match. To put the real app online, host the API and remove `buildCommand` from `vercel.json`.

## Design

The idea is a class timetable: blackboard-green header, white page, ruled lines, one highlighter-yellow accent. Typeface: Schibsted Grotesk.

- Rows on rules, not cards. No shadows, gradients, emoji, pill badges or rows of stat cards. Corners 4px.
- Yellow (`--marker`) only marks what matters. Colours elsewhere identify a roadmap (`colorOf`).
- Sentence case, plain words, no exclamation marks.
- Check 390px, 760px and 1280px wide.
