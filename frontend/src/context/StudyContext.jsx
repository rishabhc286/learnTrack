import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import api, { errorText } from '../lib/api';
import { useAuth } from './AuthContext';
import SessionDialog from '../components/SessionDialog';

const StudyContext = createContext(null);
export const useStudy = () => useContext(StudyContext);

const COLORS = ['#1f7a52', '#2c5fc9', '#c4452b', '#7d429c', '#b27800', '#117a8b', '#a8326b'];
export const NO_ROADMAP = '#6b7771';

/** The roadmaps, the study timer, and the session form: the things every page shares. */
export function StudyProvider({ children }) {
  const { user } = useAuth();
  const [roadmaps, setRoadmaps] = useState(null);
  const [error, setError] = useState(null);
  const [dialog, setDialog] = useState(null);

  const load = useCallback(() => {
    setError(null);
    api.get('/roadmaps').then((res) => setRoadmaps(res.data), (err) => setError(errorText(err)));
  }, []);
  useEffect(load, [load]);

  const putRoadmap = useCallback((r) => {
    setRoadmaps((all) => (all.some((x) => x.id === r.id) ? all.map((x) => (x.id === r.id ? r : x)) : [...all, r]));
  }, []);
  const dropRoadmap = useCallback((id) => setRoadmaps((all) => all.filter((r) => r.id !== id)), []);

  const topics = useMemo(
    () =>
      (roadmaps || []).flatMap((r) =>
        r.subjects.flatMap((s) => s.topics.map((t) => ({ ...t, subject: s.title, roadmapId: r.id, roadmap: r.title })))
      ),
    [roadmaps]
  );

  const colorOf = useCallback(
    (roadmapId) => {
      const i = (roadmaps || []).findIndex((r) => r.id === roadmapId);
      return i < 0 ? NO_ROADMAP : COLORS[i % COLORS.length];
    },
    [roadmaps]
  );

  // --- timer: timestamps rather than a counter, so it survives reloads and sleeping tabs ---
  const storageKey = `timer-${user.id}`;
  const [timer, setTimer] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(storageKey));
    } catch {
      return null;
    }
  });
  useEffect(() => {
    if (timer) localStorage.setItem(storageKey, JSON.stringify(timer));
    else localStorage.removeItem(storageKey);
  }, [timer, storageKey]);

  const elapsed = () => (timer ? timer.banked + (timer.since ? Date.now() - timer.since : 0) : 0);
  const value = {
    roadmaps,
    error,
    reload: load,
    putRoadmap,
    dropRoadmap,
    topics,
    colorOf,
    timer,
    elapsed,
    startTimer: (topicId = null) => setTimer({ topicId, startedAt: Date.now(), since: Date.now(), banked: 0 }),
    pauseTimer: () => setTimer((t) => ({ ...t, banked: t.banked + Date.now() - t.since, since: null })),
    resumeTimer: () => setTimer((t) => ({ ...t, since: Date.now() })),
    setTimerTopic: (topicId) => setTimer((t) => ({ ...t, topicId })),
    clearTimer: () => setTimer(null),
    /** {session} edits, {timer: true} saves the running timer, {date, topicId} pre-fills a new one. */
    openSession: (options = {}) => setDialog(options),
  };

  return (
    <StudyContext.Provider value={value}>
      {children}
      {dialog && <SessionDialog {...dialog} onClose={() => setDialog(null)} />}
    </StudyContext.Provider>
  );
}
