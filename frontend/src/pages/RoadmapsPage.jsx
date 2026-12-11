import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api, { errorText } from '../lib/api';
import { addDays, due, plural, today } from '../lib/format';
import { TEMPLATES, templateRequest, topicCount } from '../lib/templates';
import { useStudy } from '../context/StudyContext';
import { LoadState } from '../components/Form';
import RoadmapDialog from '../components/RoadmapDialog';
import TopicStrip from '../components/TopicStrip';

export default function RoadmapsPage() {
  const { roadmaps, error, reload, colorOf, putRoadmap } = useStudy();
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!roadmaps) return <LoadState error={error} onRetry={reload} />;

  async function useTemplate(t) {
    setBusy(true);
    try {
      const { data } = await api.post('/roadmaps', templateRequest(t, addDays(today(), t.weeks * 7)));
      putRoadmap(data);
      navigate(`/roadmaps/${data.id}`);
    } catch (err) {
      toast.error(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <header className="page-head">
        <h1>Roadmaps</h1>
        <button className="btn" onClick={() => setCreating(true)}>New roadmap</button>
      </header>

      {roadmaps.length === 0 && <p className="lede">A roadmap is a list of topics grouped by subject. Make your own, or start from one below.</p>}

      <ul className="maps">
        {roadmaps.map((r) => {
          const finished = r.totalTopics > 0 && r.completedTopics === r.totalTopics;
          const d = finished ? { text: 'Finished' } : due(r.targetDate);
          return (
            <li key={r.id}>
              <Link to={`/roadmaps/${r.id}`}>
                <div className="line">
                  <h2>{r.title}</h2>
                  <b>{r.progressPercent}%</b>
                </div>
                <TopicStrip roadmap={r} color={colorOf(r.id)} />
                <div className="line muted">
                  <span>{r.completedTopics} of {plural(r.totalTopics, 'topic')} done</span>
                  {d && <span className={d.late ? 'late' : ''}>{d.text}</span>}
                </div>
              </Link>
            </li>
          );
        })}
      </ul>

      <section className="templates">
        <h2>Start from a template</h2>
        <ul className="rows">
          {TEMPLATES.map((t) => (
            <li key={t.title}>
              <div className="grow">
                <strong>{t.title}</strong>
                <small>{t.description} {topicCount(t)} topics over {t.weeks} weeks.</small>
              </div>
              <button className="btn quiet" disabled={busy} onClick={() => useTemplate(t)}>Use this</button>
            </li>
          ))}
        </ul>
      </section>

      {creating && <RoadmapDialog onClose={() => setCreating(false)} onSaved={(r) => navigate(`/roadmaps/${r.id}`)} />}
    </>
  );
}
