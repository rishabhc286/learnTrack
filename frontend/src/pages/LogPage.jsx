import { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { announceChange, errorText } from '../lib/api';
import useApi from '../lib/useApi';
import { duration, longDate, parseDate, plural } from '../lib/format';
import { useStudy } from '../context/StudyContext';
import { useConfirm } from '../components/Dialog';
import { LoadState } from '../components/Form';

const PAGE = 20; // days

export default function LogPage() {
  const { data, error, reload } = useApi('/sessions');
  const { colorOf, openSession } = useStudy();
  const confirm = useConfirm();
  const [query, setQuery] = useState('');
  const [shown, setShown] = useState(PAGE);

  if (!data) return <LoadState error={error} onRetry={reload} />;

  const q = query.trim().toLowerCase();
  const found = data.filter((s) => !q || [s.topicTitle, s.roadmapTitle, s.notes].some((x) => x?.toLowerCase().includes(q)));
  const days = [...Map.groupBy(found, (s) => s.date)];
  const total = found.reduce((n, s) => n + s.durationMinutes, 0);
  const year = new Date().getFullYear();

  async function remove(s) {
    if (!(await confirm('Delete this session?', `${duration(s.durationMinutes)} on ${s.topicTitle || 'general study'} will be taken off your totals.`))) return;
    try {
      await api.delete(`/sessions/${s.id}`);
      announceChange();
    } catch (err) {
      toast.error(errorText(err));
    }
  }

  return (
    <>
      <header className="page-head">
        <div>
          <h1>Study log</h1>
          {data.length > 0 && <p className="lede"><mark>{duration(total)}</mark> over {plural(found.length, 'session')}{q && ' that match'}.</p>}
        </div>
        <div className="actions">
          {data.length > 0 && <input type="search" aria-label="Search the log" placeholder="Search topics and notes" value={query} onChange={(e) => setQuery(e.target.value)} />}
          <button className="btn" onClick={() => openSession()}>Log a session</button>
        </div>
      </header>

      {data.length === 0 && <div className="empty"><p>Every time you finish the timer, the session lands here. You can also add one you did away from the screen.</p></div>}
      {data.length > 0 && found.length === 0 && <div className="empty"><p>Nothing matches "{query}".</p></div>}

      <div className="log">
        {days.slice(0, shown).map(([date, list]) => (
          <section key={date}>
            <h2>
              {longDate(date)}{parseDate(date).getFullYear() !== year && ` ${parseDate(date).getFullYear()}`}
              <span>{duration(list.reduce((n, s) => n + s.durationMinutes, 0))}</span>
            </h2>
            <ul className="rows">
              {list.map((s) => (
                <li key={s.id}>
                  <time>{s.startTime.slice(0, 5)} to {s.endTime.slice(0, 5)}</time>
                  <i className="swatch" style={{ background: colorOf(s.roadmapId) }} />
                  <div className="grow">
                    <span>{s.topicTitle || 'General study'}</span>
                    {s.notes && <small>{s.notes}</small>}
                  </div>
                  <b>{duration(s.durationMinutes)}</b>
                  <button className="icon" aria-label="Edit session" title="Edit" onClick={() => openSession({ session: s })}><Pencil size={16} /></button>
                  <button className="icon" aria-label="Delete session" title="Delete" onClick={() => remove(s)}><Trash2 size={16} /></button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      {days.length > shown && <button className="btn quiet" onClick={() => setShown(shown + PAGE)}>Show earlier days</button>}
    </>
  );
}
