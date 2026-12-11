import { useState } from 'react';
import toast from 'react-hot-toast';
import api, { announceChange } from '../lib/api';
import { clock, duration, isoDate, today } from '../lib/format';
import { useStudy } from '../context/StudyContext';
import Dialog from './Dialog';
import { Field, FormError, TopicSelect, useSubmit } from './Form';

function initial({ session, fromTimer, date, topicId }, study) {
  if (session) {
    const { startTime, endTime } = session;
    return { ...session, startTime: startTime.slice(0, 5), endTime: endTime.slice(0, 5), notes: session.notes || '' };
  }
  const now = new Date();
  if (fromTimer) {
    const start = new Date(study.timer.startedAt);
    return {
      topicId: study.timer.topicId,
      date: isoDate(start),
      startTime: clock(start),
      endTime: clock(now),
      durationMinutes: Math.max(1, Math.floor(study.elapsed() / 60000)),
      notes: '',
    };
  }
  // An hour ending now is the likeliest thing to be logging; avoid crossing midnight.
  const start = new Date(Math.max(now - 3600000, new Date(now).setHours(0, 0, 0, 0)));
  return { topicId: topicId ?? null, date: date || today(), startTime: clock(start), endTime: clock(now), notes: '' };
}

export default function SessionDialog({ onClose, ...options }) {
  const { session } = options;
  const study = useStudy();
  const fromTimer = Boolean(options.timer && study.timer);
  const [form, setForm] = useState(() => initial({ ...options, fromTimer }, study));
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const { busy, error, fields, onSubmit } = useSubmit(async () => {
    const sameTimes =
      session && session.startTime.slice(0, 5) === form.startTime && session.endTime.slice(0, 5) === form.endTime;
    const body = {
      topicId: form.topicId,
      date: form.date,
      startTime: form.startTime,
      endTime: form.endTime,
      // Only a timed session, or an edit that leaves the times alone, keeps its own duration.
      durationMinutes: fromTimer || sameTimes ? Number(form.durationMinutes) : null,
      notes: form.notes,
    };
    if (session) await api.put(`/sessions/${session.id}`, body);
    else await api.post('/sessions', body);
    if (fromTimer) study.clearTimer();
    onClose();
    announceChange();
    toast(session ? 'Session updated' : 'Session logged');
  });

  return (
    <Dialog title={session ? 'Edit session' : fromTimer ? 'Save this session' : 'Log a session'} onClose={onClose}>
      <form onSubmit={onSubmit}>
        <Field label="What did you study?">
          <TopicSelect value={form.topicId} onChange={(topicId) => setForm((f) => ({ ...f, topicId }))} />
        </Field>
        {fromTimer ? (
          <Field
            label="Minutes studied"
            error={fields.durationMinutes}
            hint={`Started ${form.startTime}, timer reads ${duration(Number(form.durationMinutes) || 0)} without pauses. Lower it if you left it running.`}
          >
            <input type="number" min="1" max="1440" required value={form.durationMinutes} onChange={set('durationMinutes')} />
          </Field>
        ) : (
          <div className="field-row">
            <Field label="Date" error={fields.date}>
              <input type="date" required max={today()} value={form.date} onChange={set('date')} />
            </Field>
            <Field label="From">
              <input type="time" required value={form.startTime} onChange={set('startTime')} />
            </Field>
            <Field label="To">
              <input type="time" required value={form.endTime} onChange={set('endTime')} />
            </Field>
          </div>
        )}
        <Field label="Notes" error={fields.notes}>
          <textarea rows="3" maxLength="2000" value={form.notes} onChange={set('notes')} placeholder="What to revise, where you stopped" />
        </Field>
        <FormError>{error}</FormError>
        <footer>
          <button type="button" className="btn quiet" onClick={onClose}>Cancel</button>
          <button className="btn" disabled={busy}>{session ? 'Save changes' : 'Log session'}</button>
        </footer>
      </form>
    </Dialog>
  );
}
