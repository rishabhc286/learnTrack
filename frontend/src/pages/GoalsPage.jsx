import { useEffect, useRef, useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { announceChange, errorText } from '../lib/api';
import useApi from '../lib/useApi';
import { due } from '../lib/format';
import Dialog, { useConfirm } from '../components/Dialog';
import { Field, FormError, LoadState, useSubmit } from '../components/Form';

function GoalDialog({ goal, onClose }) {
  const [form, setForm] = useState({
    title: goal?.title || '',
    description: goal?.description || '',
    priority: goal?.priority || 'MEDIUM',
    targetDate: goal?.targetDate || '',
  });
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const { busy, error, fields, onSubmit } = useSubmit(async () => {
    const body = { ...form, targetDate: form.targetDate || null, progress: goal?.progress || 0 };
    await (goal ? api.put(`/goals/${goal.id}`, body) : api.post('/goals', body));
    onClose();
    announceChange();
  });
  return (
    <Dialog title={goal ? 'Edit goal' : 'New goal'} onClose={onClose}>
      <form onSubmit={onSubmit}>
        <Field label="Goal" error={fields.title}>
          <input required autoFocus maxLength="200" value={form.title} onChange={set('title')} placeholder="Solve 60 array problems" />
        </Field>
        <Field label="Details" error={fields.description}>
          <textarea rows="2" maxLength="1000" value={form.description} onChange={set('description')} />
        </Field>
        <div className="field-row">
          <Field label="Priority">
            <select value={form.priority} onChange={set('priority')}>
              <option value="HIGH">High</option>
              <option value="MEDIUM">Medium</option>
              <option value="LOW">Low</option>
            </select>
          </Field>
          <Field label="Reach it by">
            <input type="date" value={form.targetDate} onChange={set('targetDate')} />
          </Field>
        </div>
        <FormError>{error}</FormError>
        <footer>
          <button type="button" className="btn quiet" onClick={onClose}>Cancel</button>
          <button className="btn" disabled={busy}>{goal ? 'Save changes' : 'Set goal'}</button>
        </footer>
      </form>
    </Dialog>
  );
}

/** Drag to set progress; it saves once, shortly after you stop moving. */
function Goal({ goal, onEdit, onDelete }) {
  const [progress, setProgress] = useState(goal.progress);
  const pending = useRef(null);

  // A reload must not undo a change that hasn't been saved yet.
  useEffect(() => {
    if (!pending.current) setProgress(goal.progress);
  }, [goal.progress]);

  function change(value) {
    setProgress(value);
    clearTimeout(pending.current);
    const mine = setTimeout(async () => {
      try {
        await api.put(`/goals/${goal.id}`, { ...goal, progress: value });
        if (value === 100) toast('Goal reached. Well done.');
      } catch (err) {
        if (pending.current === mine) setProgress(goal.progress);
        toast.error(errorText(err));
      }
      if (pending.current === mine) {
        pending.current = null;
        announceChange();
      }
    }, 400);
    pending.current = mine;
  }

  const d = progress < 100 ? due(goal.targetDate) : null;
  return (
    <li className="goal">
      <div className="grow">
        <div className="line">
          <h3>{goal.title}</h3>
          {goal.priority === 'HIGH' && progress < 100 && <span className="high">High</span>}
        </div>
        {goal.description && <p className="muted">{goal.description}</p>}
        {d && <small className={d.late ? 'late' : d.soon ? 'soon' : 'muted'}>{d.text}</small>}
      </div>
      <input
        type="range" min="0" max="100" step="5" value={progress}
        aria-label={`Progress on ${goal.title}`}
        style={{ '--v': `${progress}%` }}
        onChange={(e) => change(Number(e.target.value))}
      />
      <b>{progress}%</b>
      <span className="pair">
        <button className="icon" aria-label={`Edit ${goal.title}`} title="Edit" onClick={onEdit}><Pencil size={16} /></button>
        <button className="icon" aria-label={`Delete ${goal.title}`} title="Delete" onClick={onDelete}><Trash2 size={16} /></button>
      </span>
    </li>
  );
}

export default function GoalsPage() {
  const { data, error, reload } = useApi('/goals');
  const confirm = useConfirm();
  const [editing, setEditing] = useState(null); // a goal, or 'new'

  if (!data) return <LoadState error={error} onRetry={reload} />;

  const open = data
    .filter((g) => g.progress < 100)
    .sort((a, b) => (a.targetDate || '9999').localeCompare(b.targetDate || '9999'));
  const reached = data.filter((g) => g.progress === 100);

  async function remove(goal) {
    if (!(await confirm('Delete this goal?', goal.title))) return;
    try {
      await api.delete(`/goals/${goal.id}`);
      announceChange();
    } catch (err) {
      toast.error(errorText(err));
    }
  }

  const list = (goals) => (
    <ul className="rows">
      {goals.map((g) => <Goal key={g.id} goal={g} onEdit={() => setEditing(g)} onDelete={() => remove(g)} />)}
    </ul>
  );

  return (
    <>
      <header className="page-head">
        <h1>Goals</h1>
        <button className="btn" onClick={() => setEditing('new')}>New goal</button>
      </header>
      {data.length === 0 && <div className="empty"><p>A goal is anything you can finish: a problem count, a certificate, a project. Give it a date and drag its bar as you get closer.</p></div>}
      {open.length > 0 && <section>{list(open)}</section>}
      {reached.length > 0 && (
        <section>
          <header className="section-head"><h2>Reached</h2></header>
          {list(reached)}
        </section>
      )}
      {editing && <GoalDialog goal={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />}
    </>
  );
}
