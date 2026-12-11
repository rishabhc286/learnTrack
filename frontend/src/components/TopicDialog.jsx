import { useState } from 'react';
import { X } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { errorText } from '../lib/api';
import { useStudy } from '../context/StudyContext';
import Dialog, { useConfirm } from './Dialog';
import { Field, FormError, useSubmit } from './Form';

export default function TopicDialog({ topic, onClose }) {
  const { putRoadmap } = useStudy();
  const confirm = useConfirm();
  const [form, setForm] = useState({ title: topic.title, priority: topic.priority, targetDate: topic.targetDate || '' });
  const [link, setLink] = useState({ title: '', url: '', type: 'ARTICLE' });
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const setL = (key) => (e) => setLink((f) => ({ ...f, [key]: e.target.value }));

  const save = useSubmit(async () => {
    putRoadmap((await api.put(`/topics/${topic.id}`, { ...form, targetDate: form.targetDate || null })).data);
    onClose();
  });
  const addLink = useSubmit(async () => {
    putRoadmap((await api.post(`/topics/${topic.id}/resources`, link)).data);
    setLink({ title: '', url: '', type: 'ARTICLE' });
  });

  async function remove(path) {
    try {
      putRoadmap((await api.delete(path)).data);
    } catch (err) {
      toast.error(errorText(err));
    }
  }

  return (
    <Dialog title="Edit topic" onClose={onClose}>
      <form onSubmit={save.onSubmit}>
        <Field label="Title" error={save.fields.title}>
          <input required maxLength="200" value={form.title} onChange={set('title')} />
        </Field>
        <div className="field-row">
          <Field label="Priority">
            <select value={form.priority} onChange={set('priority')}>
              <option value="HIGH">High</option>
              <option value="MEDIUM">Medium</option>
              <option value="LOW">Low</option>
            </select>
          </Field>
          <Field label="Finish by">
            <input type="date" value={form.targetDate} onChange={set('targetDate')} />
          </Field>
        </div>
        <FormError>{save.error}</FormError>
        <footer>
          <button
            type="button"
            className="text-btn late"
            onClick={async () => {
              if (!(await confirm('Delete this topic?', 'Sessions you logged on it stay in your study log.'))) return;
              onClose();
              remove(`/topics/${topic.id}`);
            }}
          >
            Delete topic
          </button>
          <button className="btn" disabled={save.busy}>Save changes</button>
        </footer>
      </form>

      <form className="links-form" onSubmit={addLink.onSubmit}>
        <h3>Links</h3>
        <ul className="rows">
          {topic.resources.map((r) => (
            <li key={r.id}>
              <span className="grow">{r.title}</span>
              <button type="button" className="icon" aria-label={`Remove ${r.title}`} onClick={() => remove(`/resources/${r.id}`)}><X size={17} /></button>
            </li>
          ))}
        </ul>
        <div className="field-row">
          <Field label="Name" error={addLink.fields.title}>
            <input required maxLength="200" value={link.title} onChange={setL('title')} />
          </Field>
          <Field label="Kind">
            <select value={link.type} onChange={setL('type')}>
              <option value="ARTICLE">Article</option>
              <option value="VIDEO">Video</option>
              <option value="DOCUMENTATION">Documentation</option>
              <option value="COURSE">Course</option>
              <option value="BOOK">Book</option>
              <option value="OTHER">Other</option>
            </select>
          </Field>
        </div>
        <Field label="Address" error={addLink.fields.url}>
          <input type="url" maxLength="1000" placeholder="https://" value={link.url} onChange={setL('url')} />
        </Field>
        <FormError>{addLink.error}</FormError>
        <footer>
          <button className="btn quiet" disabled={addLink.busy}>Add link</button>
        </footer>
      </form>
    </Dialog>
  );
}
