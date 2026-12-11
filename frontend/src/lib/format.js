const pad = (n) => String(n).padStart(2, '0');

/** Dates travel as YYYY-MM-DD and are always read in local time; new Date('2026-01-02') would read UTC. */
export function parseDate(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function isoDate(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export const today = () => isoDate(new Date());

export function addDays(iso, n) {
  const d = parseDate(iso);
  d.setDate(d.getDate() + n);
  return isoDate(d);
}

/** Days from a to b. Rounded because a day with a clock change isn't 24 hours. */
export function daysBetween(a, b) {
  return Math.round((parseDate(b) - parseDate(a)) / 86400000);
}

export function monday(iso) {
  return addDays(iso, -((parseDate(iso).getDay() + 6) % 7));
}

export function clock(date = new Date()) {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function toMinutes(time) {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

export function duration(minutes) {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (!h) return `${m}m`;
  return m ? `${h}h ${m}m` : `${h}h`;
}

export function stopwatch(ms) {
  const s = Math.floor(ms / 1000);
  const h = Math.floor(s / 3600);
  return `${h ? `${h}:` : ''}${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;
}

export function shortDate(iso) {
  const d = parseDate(iso);
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(sameYear ? {} : { year: 'numeric' }) });
}

export function longDate(iso) {
  return parseDate(iso).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
}

export function due(iso, now = today()) {
  if (!iso) return null;
  const days = daysBetween(now, iso);
  if (days < 0) return { late: true, text: days === -1 ? '1 day late' : `${-days} days late` };
  if (days === 0) return { soon: true, text: 'Due today' };
  if (days === 1) return { soon: true, text: 'Due tomorrow' };
  if (days < 7) return { soon: days < 3, text: `Due ${parseDate(iso).toLocaleDateString('en-GB', { weekday: 'long' })}` };
  return { text: `Due ${shortDate(iso)}` };
}

export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
