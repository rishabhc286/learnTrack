import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Pencil, Play, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { errorText } from '../lib/api';
import { due, plural } from '../lib/format';
import { useStudy } from '../context/StudyContext';
import { useConfirm } from '../components/Dialog';
import { LoadState } from '../components/Form';
import RoadmapDialog from '../components/RoadmapDialog';
import StatusButton from '../components/StatusButton';
import TopicDialog from '../components/TopicDialog';
import TopicStrip from '../components/TopicStrip';

/** Type a title, press Enter, carry on typing the next one. */
function QuickAdd({ label, onAdd }) {
  const [title, setTitle] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    if (!title.trim() || busy) return;
    setBusy(true);
    if (await onAdd(title.trim())) setTitle('');
    setBusy(false);
  }
  return (
    <form className="quick-add" onSubmit={submit}>
      <input aria-label={label} placeholder={label} maxLength="150" value={title} onChange={(e) => setTitle(e.target.value)} />
      {title.trim() && <button className="btn small" disabled={busy}>Add</button>}
    </form>
  );
}

function SubjectTitle({ subject, onRename }) {
  const [editing, setEditing] = useState(false);
  if (!editing) return <h2><button className="plain" title="Rename" onClick={() => setEditing(true)}>{subject.title}</button></h2>;
  return (
    <input
      className="rename"
      aria-label="Subject title"
      autoFocus
      maxLength="150"
      defaultValue={subject.title}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.target.blur();
        if (e.key === 'Escape') setEditing(false);
      }}
      onBlur={(e) => {
        const title = e.target.value.trim();
        if (title && title !== subject.title) onRename(title);
        setEditing(false);
      }}
    />
  );
}

export default function RoadmapPage() {
  const id = Number(useParams().id);
  const navigate = useNavigate();
  const confirm = useConfirm();
  const study = useStudy();
  const { roadmaps, error, reload, putRoadmap, dropRoadmap, colorOf } = study;
  const [editing, setEditing] = useState(false);
  const [topicId, setTopicId] = useState(null);

  if (!roadmaps) return <LoadState error={error} onRetry={reload} />;
  const roadmap = roadmaps.find((r) => r.id === id);
  if (!roadmap) return <div className="empty"><p>There's no roadmap here. It may have been deleted.</p><Link className="btn" to="/roadmaps">All roadmaps</Link></div>;

  /** Every edit below a roadmap answers with the whole roadmap. */
  async function change(request) {
    try {
      putRoadmap((await request()).data);
      return true;
    } catch (err) {
      toast.error(errorText(err));
      return false;
    }
  }

  async function deleteRoadmap() {
    if (!(await confirm(`Delete "${roadmap.title}"?`, `Its ${plural(roadmap.totalTopics, 'topic')} go with it. Your study log stays.`))) return;
    try {
      await api.delete(`/roadmaps/${id}`);
      navigate('/roadmaps');
      dropRoadmap(id);
    } catch (err) {
      toast.error(errorText(err));
    }
  }

  async function deleteSubject(s) {
    if (s.topics.length && !(await confirm(`Delete "${s.title}"?`, `Its ${plural(s.topics.length, 'topic')} go with it. Your study log stays.`))) return;
    change(() => api.delete(`/subjects/${s.id}`));
  }

  const d = due(roadmap.targetDate);
  const editingTopic = roadmap.subjects.flatMap((s) => s.topics).find((t) => t.id === topicId);

  return (
    <>
      <header className="page-head">
        <div>
          <Link to="/roadmaps" className="back">Roadmaps</Link>
          <h1>{roadmap.title}</h1>
          {roadmap.description && <p className="lede">{roadmap.description}</p>}
        </div>
        <div className="actions">
          <button className="btn quiet" onClick={() => setEditing(true)}>Edit</button>
          <button className="btn quiet" onClick={deleteRoadmap}>Delete</button>
        </div>
      </header>

      <div className="map-status">
        <TopicStrip roadmap={roadmap} color={colorOf(id)} />
        <div className="line muted">
          <span>{roadmap.completedTopics} of {plural(roadmap.totalTopics, 'topic')} done</span>
          {d && <span className={d.late && roadmap.progressPercent < 100 ? 'late' : ''}>{d.text}</span>}
        </div>
      </div>

      <div className="subjects" style={{ '--c': colorOf(id) }}>
        {roadmap.subjects.map((s) => (
          <section key={s.id}>
            <header className="section-head">
              <SubjectTitle subject={s} onRename={(title) => change(() => api.put(`/subjects/${s.id}`, { title }))} />
              <span className="muted">{s.topics.filter((t) => t.status === 'COMPLETED').length}/{s.topics.length}</span>
              <button className="icon reveal" aria-label={`Delete ${s.title}`} onClick={() => deleteSubject(s)}><Trash2 size={16} /></button>
            </header>
            <ul className="rows topics">
              {s.topics.map((t) => {
                const td = t.status === 'COMPLETED' ? null : due(t.targetDate);
                return (
                  <li key={t.id} data-s={t.status}>
                    <StatusButton topic={t} onChange={(status) => change(() => api.patch(`/topics/${t.id}/status`, { status }))} />
                    <div className="grow">
                      <span className="topic-title">{t.title}</span>
                      {t.resources.length > 0 && (
                        <small>
                          {t.resources.map((r) =>
                            r.url ? <a key={r.id} href={r.url} target="_blank" rel="noopener noreferrer">{r.title}</a> : <span key={r.id}>{r.title}</span>
                          )}
                        </small>
                      )}
                    </div>
                    {t.priority === 'HIGH' && t.status !== 'COMPLETED' && <span className="high">High</span>}
                    {td && <span className={td.late ? 'late' : td.soon ? 'soon' : 'muted'}>{td.text}</span>}
                    <button className="icon" disabled={Boolean(study.timer)} title={study.timer ? 'Finish the running timer first' : 'Start the timer on this'} aria-label={`Start the timer on ${t.title}`} onClick={() => study.startTimer(t.id)}><Play size={16} /></button>
                    <button className="icon" aria-label={`Edit ${t.title}`} title="Edit" onClick={() => setTopicId(t.id)}><Pencil size={16} /></button>
                  </li>
                );
              })}
            </ul>
            <QuickAdd label="Add a topic" onAdd={(title) => change(() => api.post(`/subjects/${s.id}/topics`, { title }))} />
          </section>
        ))}
        <section>
          <QuickAdd label={roadmap.subjects.length ? 'Add a subject' : 'Name the first subject, such as Unit 1'} onAdd={(title) => change(() => api.post(`/roadmaps/${id}/subjects`, { title }))} />
        </section>
      </div>

      {editing && <RoadmapDialog roadmap={roadmap} onClose={() => setEditing(false)} />}
      {editingTopic && <TopicDialog topic={editingTopic} onClose={() => setTopicId(null)} />}
    </>
  );
}
