import { useState } from 'react';
import { errorText } from '../lib/api';
import { useStudy } from '../context/StudyContext';

export function Field({ label, hint, error, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {error ? <em className="field-error">{error}</em> : hint && <em>{hint}</em>}
    </label>
  );
}

/** Runs a submit handler with a busy flag and a message or per-field errors when it fails. */
export function useSubmit(handler) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [fields, setFields] = useState({});
  async function onSubmit(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setFields({});
    try {
      await handler();
    } catch (err) {
      const f = err.response?.data?.fields || {};
      setFields(f);
      if (!Object.keys(f).length) setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, fields, onSubmit };
}

export function FormError({ children }) {
  return children ? <p className="form-error" role="alert">{children}</p> : null;
}

/** Every topic, grouped by roadmap. */
export function TopicSelect({ value, onChange, ...rest }) {
  const { roadmaps } = useStudy();
  return (
    <select value={value ?? ''} onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)} {...rest}>
      <option value="">No particular topic</option>
      {(roadmaps || []).map((r) => (
        <optgroup key={r.id} label={r.title}>
          {r.subjects.flatMap((s) => s.topics).map((t) => (
            <option key={t.id} value={t.id}>{t.title}</option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}

export function LoadState({ error, onRetry }) {
  if (!error) return <p className="loading" role="status">Loading</p>;
  return (
    <div className="empty" role="alert">
      <p>{error}</p>
      <button className="btn" onClick={onRetry}>Try again</button>
    </div>
  );
}
