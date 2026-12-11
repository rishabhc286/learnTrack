import { Check } from 'lucide-react';

const NEXT = { NOT_STARTED: 'IN_PROGRESS', IN_PROGRESS: 'COMPLETED', COMPLETED: 'NOT_STARTED' };
const LABEL = { NOT_STARTED: 'not started', IN_PROGRESS: 'in progress', COMPLETED: 'done' };

/** Empty, half, ticked. Each press moves to the next. */
export default function StatusButton({ topic, onChange }) {
  return (
    <button
      className="tick"
      data-s={topic.status}
      onClick={() => onChange(NEXT[topic.status])}
      aria-label={`${topic.title}: ${LABEL[topic.status]}. Mark ${LABEL[NEXT[topic.status]]}`}
      title={`Mark ${LABEL[NEXT[topic.status]]}`}
    >
      <i>{topic.status === 'COMPLETED' && <Check size={14} strokeWidth={3.5} />}</i>
    </button>
  );
}
