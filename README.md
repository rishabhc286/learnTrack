# LearnTrack

Plan what to learn, time your study, and see where the hours went.

- **Today:** your week as a timetable, with each session drawn when it happened, and what is due next
- **Roadmaps:** subjects, topics, deadlines and links, from scratch or a template
- **Study log:** a timer that survives reloads and pauses, or sessions added by hand
- **Goals** and **Progress:** streaks, a study calendar, and milestones
- **Skill gap:** what a career role asks for against what you have studied, with a week-by-week plan

Built with React and Vite, Spring Boot 3.5 (Spring Security with JWT, Spring Data JPA, Flyway) and PostgreSQL.

## Run it on your machine

You need Java 21 or newer, Maven and Node 20.19 or newer. No database is needed: the `local` profile keeps its data in a file.

```bash
# 1. API, on http://localhost:8081
cd backend
mvn spring-boot:run "-Dspring-boot.run.profiles=local"

# 2. Web app, on http://localhost:5173 (in a second terminal)
cd frontend
npm install
npm run dev
```

Create an account, or sign in as `demo@learntrack.dev`. Its password is printed in the API log the first time it starts; set `DEMO_PASSWORD` beforehand to choose your own.

## Run it on PostgreSQL

Start the API without the `local` profile, with these environment variables. Tables are created on first start.

| Variable | Default | |
|---|---|---|
| `DB_URL` | `jdbc:postgresql://localhost:5432/learntrack` | |
| `DB_USER` | `learntrack` | |
| `DB_PASSWORD` | | |
| `JWT_SECRET` | | Required. At least 32 random characters |
| `PORT` | `8081` | |
| `SEED_DEMO` | `false` | `true` adds the demo account |
| `DEMO_PASSWORD` | random, printed in the log | Password for the demo account |

## Demo on Vercel

[learntrack-lyart.vercel.app](https://learntrack-lyart.vercel.app) is the interface only, with sample data kept in your browser and no sign-in. It does not use the Spring Boot API; run the project as above for the full system.

## Tests

```bash
cd backend && mvn test
cd frontend && npm test
```

## Team 36

Mini Project II (BCSJ 0962): Rishabh Chaudhary, Akshit Jaiswal, Devesh Tiwari, Palak Khandelwal
