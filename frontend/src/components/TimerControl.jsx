import { useEffect, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { stopwatch } from '../lib/format';
import { useStudy } from '../context/StudyContext';
import { useConfirm } from './Dialog';

/** The study timer in the header; it stays with you on every page. */
export default function TimerControl() {
  const { timer, elapsed, topics, startTimer, pauseTimer, resumeTimer, clearTimer, openSession } = useStudy();
  const confirm = useConfirm();
  const [, tick] = useState(0);

  useEffect(() => {
    if (!timer?.since) return undefined;
    const id = setInterval(() => tick((n) => n + 1), 1000);
    return () => clearInterval(id);
  }, [timer?.since]);

  const time = timer ? stopwatch(elapsed()) : '';
  useEffect(() => {
    document.title = timer?.since ? `${time} · LearnTrack` : 'LearnTrack';
  }, [time, timer?.since]);

  if (!timer) {
    return (
      <button className="btn marker" onClick={() => startTimer()}>
        <Play size={15} fill="currentColor" /> Start studying
      </button>
    );
  }
  const topic = topics.find((t) => t.id === timer.topicId);
  return (
    <div className="timer">
      <button className="icon" onClick={timer.since ? pauseTimer : resumeTimer} aria-label={timer.since ? 'Pause timer' : 'Resume timer'}>
        {timer.since ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" />}
      </button>
      <strong>{time}</strong>
      <span className="timer-topic">{topic?.title || (timer.since ? 'Studying' : 'Paused')}</span>
      <button className="btn marker small" onClick={() => openSession({ timer: true })}>Finish</button>
      <button
        className="text-btn"
        onClick={async () => (await confirm('Discard this timer?', `${time} will not be logged.`, 'Discard')) && clearTimer()}
      >
        Discard
      </button>
    </div>
  );
}
