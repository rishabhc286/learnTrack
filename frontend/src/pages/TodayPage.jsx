import { Link } from 'react-router-dom';
import { Play } from 'lucide-react';
import useApi from '../lib/useApi';
import { due, duration, longDate, plural, today } from '../lib/format';
import { useStudy } from '../context/StudyContext';
import { LoadState } from '../components/Form';
import Timetable from '../components/Timetable';

const WEIGHT = { HIGH: 0, MEDIUM: 1, LOW: 2 };

/** Earliest deadline first; undated topics follow, those in progress ahead of the rest. */
function upNext(topics) {
  return topics
    .filter((t) => t.status !== 'COMPLETED' && (t.targetDate || t.status === 'IN_PROGRESS'))
    .sort(
      (a, b) =>
        (a.targetDate || '9999').localeCompare(b.targetDate || '9999') || WEIGHT[a.priority] - WEIGHT[b.priority]
    )
    .slice(0, 6);
}

function WeekSentence({ summary: s }) {
  if (!s.sessionCount) return <p className="lede">Nothing logged yet. Press Start studying when you sit down, and Finish when you get up.</p>;
  return (
    <p className="lede">
      <mark>{duration(s.weekMinutes)}</mark> this week
      {s.lastWeekMinutes > 0 && `, after ${duration(s.lastWeekMinutes)} last week`}
      {s.currentStreak > 1 && `. ${s.currentStreak} days in a row`}
      {s.currentStreak > 0 && s.todayMinutes === 0 && ', if you study today'}.
    </p>
  );
}

export default function TodayPage() {
  const study = useStudy();
  const summary = useApi('/analytics/summary');
  const sessions = useApi('/sessions');
  const goals = useApi('/goals');

  const error = study.error || summary.error || sessions.error || goals.error;
  if (!study.roadmaps || !summary.data || !sessions.data || !goals.data) {
    return <LoadState error={error} onRetry={() => { study.reload(); summary.reload(); sessions.reload(); goals.reload(); }} />;
  }

  const next = upNext(study.topics);
  const openGoals = goals.data.filter((g) => g.progress < 100);

  return (
    <>
      <header className="page-head">
        <div>
          <h1>{longDate(today())}</h1>
          <WeekSentence summary={summary.data} />
        </div>
      </header>

      {study.roadmaps.length === 0 && (
        <div className="callout">
          <p><strong>Start with a roadmap.</strong> List what you need to learn, or pick a ready-made one, and tick topics off as you go.</p>
          <Link className="btn" to="/roadmaps">Choose a roadmap</Link>
        </div>
      )}

      <Timetable sessions={sessions.data} />

      <div className="two-col">
        <section>
          <header className="section-head">
            <h2>Up next</h2>
            <Link to="/roadmaps">All roadmaps</Link>
          </header>
          {next.length === 0 ? (
            <p className="muted">Topics with a due date, or already in progress, show up here.</p>
          ) : (
            <ul className="rows">
              {next.map((t) => {
                const d = due(t.targetDate);
                return (
                  <li key={t.id}>
                    <i className="swatch" style={{ background: study.colorOf(t.roadmapId) }} />
                    <div className="grow">
                      <Link to={`/roadmaps/${t.roadmapId}`}>{t.title}</Link>
                      <small>{t.roadmap}</small>
                    </div>
                    {d && <span className={d.late ? 'late' : d.soon ? 'soon' : 'muted'}>{d.text}</span>}
                    <button
                      className="icon"
                      disabled={Boolean(study.timer)}
                      title={study.timer ? 'Finish the running timer first' : 'Start the timer on this'}
                      aria-label={`Start the timer on ${t.title}`}
                      onClick={() => study.startTimer(t.id)}
                    >
                      <Play size={17} />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section>
          <header className="section-head">
            <h2>Goals</h2>
            <Link to="/goals">All goals</Link>
          </header>
          {openGoals.length === 0 ? (
            <p className="muted">
              {goals.data.length ? `All ${plural(goals.data.length, 'goal')} reached.` : 'No goals yet. Set one with a date to work towards.'}
            </p>
          ) : (
            <ul className="rows">
              {openGoals.slice(0, 4).map((g) => {
                const d = due(g.targetDate);
                return (
                  <li key={g.id} className="stack">
                    <div className="line">
                      <span className="grow">{g.title}</span>
                      <b>{g.progress}%</b>
                    </div>
                    <div className="meter"><i style={{ width: `${g.progress}%` }} /></div>
                    {d && <small className={d.late ? 'late' : ''}>{d.text}</small>}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
