/** One cell per topic, grouped by subject: the shape of a whole roadmap at a glance. */
export default function TopicStrip({ roadmap, color }) {
  const subjects = roadmap.subjects.filter((s) => s.topics.length);
  if (!subjects.length) return <div className="strip none">No topics yet</div>;
  return (
    <div
      className="strip"
      style={{ '--c': color }}
      role="img"
      aria-label={`${roadmap.completedTopics} of ${roadmap.totalTopics} topics complete`}
    >
      {subjects.map((s) => (
        <div key={s.id} style={{ flexGrow: s.topics.length }} title={s.title}>
          {s.topics.map((t) => <i key={t.id} data-s={t.status} />)}
        </div>
      ))}
    </div>
  );
}
