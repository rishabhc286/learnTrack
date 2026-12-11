import { useState } from 'react';
import api from '../lib/api';
import { useStudy } from '../context/StudyContext';
import Dialog from './Dialog';
import { Field, FormError, useSubmit } from './Form';

export default function RoadmapDialog({ roadmap, onClose, onSaved }) {
  const { putRoadmap } = useStudy();
  const [form, setForm] = useState({
    title: roadmap?.title || '',
    description: roadmap?.description || '',
    targetDate: roadmap?.targetDate || '',
  });
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const { busy, error, fields, onSubmit } = useSubmit(async () => {
    const body = { ...form, targetDate: form.targetDate || null };
    const { data } = roadmap ? await api.put(`/roadmaps/${roadmap.id}`, body) : await api.post('/roadmaps', body);
    putRoadmap(data);
    onClose();
    onSaved?.(data);
  });
  return (
    <Dialog title={roadmap ? 'Edit roadmap' : 'New roadmap'} onClose={onClose}>
      <form onSubmit={onSubmit}>
        <Field label="Title" error={fields.title}>
          <input required maxLength="150" autoFocus value={form.title} onChange={set('title')} placeholder="Operating systems, semester 5" />
        </Field>
        <Field label="What it covers" error={fields.description}>
          <textarea rows="2" maxLength="1000" value={form.description} onChange={set('description')} />
        </Field>
        <Field label="Finish by">
          <input type="date" value={form.targetDate} onChange={set('targetDate')} />
        </Field>
        <FormError>{error}</FormError>
        <footer>
          <button type="button" className="btn quiet" onClick={onClose}>Cancel</button>
          <button className="btn" disabled={busy}>{roadmap ? 'Save changes' : 'Create roadmap'}</button>
        </footer>
      </form>
    </Dialog>
  );
}
