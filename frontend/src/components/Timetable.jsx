import { useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { addDays, clock, duration, monday, parseDate, shortDate, toMinutes, today } from '../lib/format';
import { useStudy } from '../context/StudyContext';

const DAY_END = 24 * 60;

/** The week as a class timetable, with each session drawn at the time it happened. */
export default function Timetable({ sessions }) {
  const { colorOf, openSession, roadmaps } = useStudy();
  const now = today();
  const [weekStart, setWeekStart] = useState(() => monday(now));
  const thisWeek = monday(now);

  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const week = sessions.filter((s) => s.date >= days[0] && s.date <= days[6]);
  const earliest = week.reduce((min, s) => Math.min(min, toMinutes(s.startTime)), 6 * 60);
  const open = Math.floor(earliest / 180) * 180; // a multiple of three hours, so the axis labels are round
  const x = (min) => ((min - open) / (DAY_END - open)) * 100;
  const hours = [];
  for (let m = open; m < DAY_END; m += 180) hours.push(m);

  const seen = new Set(week.map((s) => s.roadmapId));
  const total = week.reduce((sum, s) => sum + s.durationMinutes, 0);

  return (
    <section className="timetable" aria-label="Week timetable">
      <header>
        <h2>{weekStart === thisWeek ? 'This week' : `${shortDate(days[0])} to ${shortDate(days[6])}`}</h2>
        <span className="total">{duration(total)}</span>
        <div className="legend">
          {(roadmaps || []).filter((r) => seen.has(r.id)).map((r) => (
            <span key={r.id}><i style={{ background: colorOf(r.id) }} />{r.title}</span>
          ))}
        </div>
        <div className="pager">
          <button className="icon" aria-label="Previous week" onClick={() => setWeekStart(addDays(weekStart, -7))}><ChevronLeft size={20} /></button>
          <button className="icon" aria-label="Next week" disabled={weekStart >= thisWeek} onClick={() => setWeekStart(addDays(weekStart, 7))}><ChevronRight size={20} /></button>
        </div>
      </header>
      <div className="tt-grid">
        <div className="tt-axis" aria-hidden="true">
          {hours.map((m) => <span key={m} style={{ left: `${x(m)}%` }}>{m / 60}:00</span>)}
        </div>
        {days.map((date) => {
          const list = week.filter((s) => s.date === date);
          const sum = list.reduce((n, s) => n + s.durationMinutes, 0);
          const future = date > now;
          return (
            <div key={date} className={`tt-day${date === now ? ' is-today' : ''}${future ? ' is-future' : ''}`}>
              <div className="tt-name">
                {parseDate(date).toLocaleDateString('en-GB', { weekday: 'short' })} <b>{parseDate(date).getDate()}</b>
              </div>
              <div className="tt-track">
                {hours.slice(1).map((m) => <hr key={m} style={{ left: `${x(m)}%` }} />)}
                {list.map((s) => {
                  const start = toMinutes(s.startTime);
                  const span = (toMinutes(s.endTime) - start + DAY_END) % DAY_END || s.durationMinutes;
                  return (
                    <button
                      key={s.id}
                      style={{ left: `${x(start)}%`, width: `${x(Math.min(DAY_END, start + span)) - x(start)}%`, background: colorOf(s.roadmapId) }}
                      onClick={() => openSession({ session: s })}
                      title={`${s.topicTitle || 'Study session'}\n${s.startTime.slice(0, 5)} to ${s.endTime.slice(0, 5)}, ${duration(s.durationMinutes)}`}
                    >
                      <span>{s.topicTitle || 'Study session'}</span>
                    </button>
                  );
                })}
                {date === now && <em style={{ left: `${x(toMinutes(clock()))}%` }} />}
              </div>
              <div className="tt-sum">
                {sum > 0 && duration(sum)}
                {!future && (
                  <button className="icon" aria-label={`Log a session on ${shortDate(date)}`} onClick={() => openSession({ date })}><Plus size={17} /></button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
