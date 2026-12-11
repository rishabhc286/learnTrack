import useApi from '../lib/useApi';
import { addDays, duration, parseDate, plural, shortDate, today } from '../lib/format';
import { NO_ROADMAP, useStudy } from '../context/StudyContext';
import { LoadState } from '../components/Form';

const WEEKS = 16;
const level = (min) => (min === 0 ? 0 : min < 45 ? 1 : min < 90 ? 2 : min < 150 ? 3 : 4);
const month = (date) => date.toLocaleDateString('en-GB', { month: 'short' });

function Calendar({ days }) {
  const weeks = [];
  for (let i = 0; i < days.length; i += 7) weeks.push(days.slice(i, i + 7));
  return (
    <div className="calendar" role="img" aria-label={`Study on ${days.filter((d) => d.minutes).length} of the last ${days.length} days`}>
      <div className="cal-names"><span /><span>Mon</span><span /><span>Wed</span><span /><span>Fri</span><span /><span>Sun</span></div>
      {weeks.map((w, i) => {
        const first = parseDate(w[0].date);
        const label = i === 0 || first.getMonth() !== parseDate(weeks[i - 1][0].date).getMonth();
        return (
          <div key={w[0].date}>
            <span>{label && month(first)}</span>
            {w.map((d) => <i key={d.date} data-l={level(d.minutes)} title={`${shortDate(d.date)}: ${d.minutes ? duration(d.minutes) : 'nothing'}`} />)}
          </div>
        );
      })}
    </div>
  );
}

function Bars({ rows }) {
  const max = Math.max(1, ...rows.map((r) => r.minutes));
  return (
    <ul className="bars">
      {rows.map((r) => (
        <li key={r.key}>
          <span>{r.label}</span>
          <div><i style={{ width: `${(r.minutes / max) * 100}%`, background: r.color }} /></div>
          <b>{duration(r.minutes)}</b>
        </li>
      ))}
    </ul>
  );
}

function progressText(a) {
  return a.unit === 'minutes'
    ? `${duration(a.progress)} of ${duration(a.target)}`
    : `${a.progress} of ${a.target}`;
}

export default function ProgressPage() {
  const { colorOf } = useStudy();
  const weekday = (parseDate(today()).getDay() + 6) % 7; // Monday is 0
  const summary = useApi('/analytics/summary');
  const daily = useApi(`/analytics/daily?days=${(WEEKS - 1) * 7 + weekday + 1}`);
  const monthly = useApi('/analytics/monthly');
  const sessions = useApi('/sessions');
  const milestones = useApi('/achievements');
  const all = [summary, daily, monthly, sessions, milestones];
  if (all.some((x) => !x.data)) {
    return <LoadState error={all.find((x) => x.error)?.error} onRetry={() => all.forEach((x) => x.reload())} />;
  }

  const s = summary.data;
  const since = addDays(today(), -29);
  const split = new Map();
  sessions.data.filter((x) => x.date >= since).forEach((x) => {
    const key = x.roadmapId ?? 'none';
    const row = split.get(key) || { key, label: x.roadmapTitle || 'Other study', minutes: 0, color: x.roadmapId ? colorOf(x.roadmapId) : NO_ROADMAP };
    row.minutes += x.durationMinutes;
    split.set(key, row);
  });
  const where = [...split.values()].sort((a, b) => b.minutes - a.minutes);
  const earned = milestones.data.filter((m) => m.awardedAt);

  return (
    <>
      <header className="page-head"><h1>Progress</h1></header>

      <dl className="figures">
        <div><dt>Studied in all</dt><dd>{duration(s.totalMinutes)}</dd></div>
        <div><dt>Current streak</dt><dd>{plural(s.currentStreak, 'day')}</dd></div>
        <div><dt>Longest streak</dt><dd>{plural(s.longestStreak, 'day')}</dd></div>
        <div><dt>Topics done</dt><dd>{s.completedTopics} of {s.totalTopics}</dd></div>
      </dl>

      <section>
        <header className="section-head"><h2>The last {WEEKS} weeks</h2></header>
        <Calendar days={daily.data} />
      </section>

      <div className="two-col">
        <section>
          <header className="section-head"><h2>Where the last 30 days went</h2></header>
          {where.length ? <Bars rows={where} /> : <p className="muted">Nothing logged in the last 30 days.</p>}
        </section>
        <section>
          <header className="section-head"><h2>Month by month</h2></header>
          <Bars rows={monthly.data.map((m) => ({ key: m.month, label: month(parseDate(`${m.month}-01`)), minutes: m.minutes }))} />
        </section>
      </div>

      <section>
        <header className="section-head"><h2>Milestones</h2><span className="muted">{earned.length} of {milestones.data.length}</span></header>
        <ul className="milestones">
          {milestones.data.map((m) => (
            <li key={m.code} className={m.awardedAt ? 'got' : ''}>
              <strong>{m.title}</strong>
              <span>{m.description}</span>
              <small>{m.awardedAt ? `Earned ${new Date(m.awardedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}` : progressText(m)}</small>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
