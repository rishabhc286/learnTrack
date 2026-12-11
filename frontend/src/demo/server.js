/**
 * Stands in for the API in the demo build (npm run build:demo), keeping everything in the visitor's
 * own browser. It mirrors the Spring Boot rules; the real build never loads this file.
 */
import catalog from './skills.json' with { type: 'json' };
import { addDays, isoDate, monday, today, toMinutes } from '../lib/format.js';
import { seed } from './seed.js';

const KEY = 'demo-data';
let db = load();

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (saved) return saved;
  } catch {
    // Storage is blocked or damaged: start fresh.
  }
  return seed();
}

function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    // Storage is blocked or full: the demo still works until the page is closed.
  }
}

export function reset() {
  db = seed();
  save();
}

class Failure extends Error {
  constructor(status, message, fields = {}) {
    super(message);
    this.response = { status, data: { message, fields } };
  }
}
const invalid = (message, fields) => new Failure(400, message, fields);
const found = (thing, name) => {
  if (!thing) throw new Failure(404, `${name} not found`);
  return thing;
};
const id = () => ++db.lastId;
const clean = (s) => s?.trim() || null;
const sum = (list) => list.reduce((n, s) => n + s.durationMinutes, 0);

function title(body, what) {
  const t = clean(body.title);
  if (!t) throw invalid(`Give the ${what} a title`, { title: `Give the ${what} a title` });
  return t;
}

// --- roadmaps ---

const subjects = () => db.roadmaps.flatMap((r) => r.subjects);
const topics = () => subjects().flatMap((s) => s.topics);
const topicsOf = (r) => r.subjects.flatMap((s) => s.topics);
const findRoadmap = (n) => found(db.roadmaps.find((r) => r.id === n), 'Roadmap');
const findSubject = (n) => found(subjects().find((s) => s.id === n), 'Subject');
const findTopic = (n) => found(topics().find((t) => t.id === n), 'Topic');
const ownerOf = (topic) => db.roadmaps.find((r) => topicsOf(r).includes(topic));

function roadmapView(r) {
  const all = topicsOf(r);
  const completedTopics = all.filter((t) => t.status === 'COMPLETED').length;
  return { ...r, completedTopics, totalTopics: all.length, progressPercent: all.length ? Math.floor((completedTopics * 100) / all.length) : 0 };
}

function newResource(body) {
  const url = clean(body.url);
  if (url && !/^https?:\/\/\S+$/.test(url)) throw invalid('Links must start with http:// or https://', { url: 'Links must start with http:// or https://' });
  return { id: id(), title: title(body, 'resource'), url, type: body.type || 'OTHER' };
}

function newTopic(body) {
  return {
    id: id(), title: title(body, 'topic'), status: 'NOT_STARTED', priority: body.priority || 'MEDIUM',
    targetDate: body.targetDate || null, completedOn: null, resources: (body.resources || []).map(newResource),
  };
}

function newSubject(body, orderIndex) {
  return { id: id(), title: title(body, 'subject'), orderIndex, topics: (body.topics || []).map(newTopic) };
}

const roadmapFields = (body) => ({ title: title(body, 'roadmap'), description: clean(body.description), targetDate: body.targetDate || null });

// --- sessions and goals ---

function sessionView(s) {
  const topic = topics().find((t) => t.id === s.topicId);
  const roadmap = topic && ownerOf(topic);
  return { ...s, topicId: topic?.id ?? null, topicTitle: topic?.title ?? s.topicTitle, roadmapId: roadmap?.id ?? null, roadmapTitle: roadmap?.title ?? null };
}

function sessionFields(body, before) {
  if (body.date > today()) throw invalid("You can't log a session in the future");
  let span = toMinutes(body.endTime) - toMinutes(body.startTime);
  let minutes = body.durationMinutes;
  if (minutes == null) {
    if (span <= 0) throw invalid('End time must be after start time');
    minutes = span;
  } else {
    if (span < 0) span += 1440;
    if (minutes < 1 || minutes > span + 1) throw invalid("Duration doesn't fit between the start and end times");
  }
  return {
    topicId: body.topicId ?? null,
    topicTitle: body.topicId ? findTopic(body.topicId).title : before && !sessionView(before).topicId ? before.topicTitle : null,
    date: body.date, startTime: body.startTime, endTime: body.endTime, durationMinutes: minutes, notes: clean(body.notes),
  };
}

const goalView = (g) => ({ ...g, status: g.progress >= 100 ? 'COMPLETED' : g.progress > 0 ? 'IN_PROGRESS' : 'NOT_STARTED' });
const goalFields = (b) => ({
  title: title(b, 'goal'), description: clean(b.description), priority: b.priority || 'MEDIUM', progress: b.progress || 0, targetDate: b.targetDate || null,
});

// --- progress ---

function streaks() {
  let run = 0, longest = 0, last = null;
  for (const day of [...new Set(db.sessions.map((s) => s.date))].sort()) {
    run = last && addDays(last, 1) === day ? run + 1 : 1;
    longest = Math.max(longest, run);
    last = day;
  }
  return { current: last && last >= addDays(today(), -1) ? run : 0, longest };
}

function summary() {
  const now = today();
  const week = monday(now);
  const all = topics();
  const done = (t) => t.status === 'COMPLETED';
  const finished = db.roadmaps.filter((r) => topicsOf(r).length && topicsOf(r).every(done)).length;
  const { current, longest } = streaks();
  return {
    totalMinutes: sum(db.sessions),
    sessionCount: db.sessions.length,
    todayMinutes: sum(db.sessions.filter((s) => s.date === now)),
    weekMinutes: sum(db.sessions.filter((s) => s.date >= week)),
    lastWeekMinutes: sum(db.sessions.filter((s) => s.date >= addDays(week, -7) && s.date < week)),
    currentStreak: current,
    longestStreak: longest,
    totalTopics: all.length,
    completedTopics: all.filter(done).length,
    inProgressTopics: all.filter((t) => t.status === 'IN_PROGRESS').length,
    activeRoadmaps: db.roadmaps.length - finished,
    completedRoadmaps: finished,
    completedGoals: db.goals.filter((g) => g.progress === 100).length,
  };
}

const daily = (count) =>
  Array.from({ length: count }, (_, i) => addDays(today(), i - count + 1))
    .map((date) => ({ date, minutes: sum(db.sessions.filter((s) => s.date === date)) }));

function monthly(count) {
  const now = new Date();
  return Array.from({ length: count }, (_, i) => isoDate(new Date(now.getFullYear(), now.getMonth() - count + 1 + i, 1)).slice(0, 7))
    .map((month) => ({ month, minutes: sum(db.sessions.filter((s) => s.date.startsWith(month))) }));
}

const MILESTONES = [
  ['FIRST_SESSION', 'First session', 'Log your first study session', 1, 'sessions', 'sessionCount'],
  ['STREAK_7', 'One week straight', 'Study seven days in a row', 7, 'days', 'longestStreak'],
  ['STREAK_30', 'One month straight', 'Study thirty days in a row', 30, 'days', 'longestStreak'],
  ['HOURS_10', 'Ten hours', 'Log ten hours of study', 600, 'minutes', 'totalMinutes'],
  ['HOURS_100', 'Hundred hours', 'Log one hundred hours of study', 6000, 'minutes', 'totalMinutes'],
  ['TOPICS_10', 'Ten topics', 'Complete ten topics', 10, 'topics', 'completedTopics'],
  ['TOPICS_50', 'Fifty topics', 'Complete fifty topics', 50, 'topics', 'completedTopics'],
  ['ROADMAP_1', 'End of the road', 'Complete every topic in a roadmap', 1, 'roadmaps', 'completedRoadmaps'],
  ['GOALS_5', 'Five goals', 'Reach five goals', 5, 'goals', 'completedGoals'],
];

function milestones() {
  const s = summary();
  return MILESTONES.map(([code, name, description, target, unit, measure]) => {
    if (s[measure] >= target) db.awards[code] ||= new Date().toISOString();
    const awardedAt = db.awards[code] || null;
    return { code, title: name, description, target, unit, awardedAt, progress: awardedAt ? target : s[measure] };
  });
}

// --- skill gap ---

function covers(skill, text) {
  const any = catalog.skills[skill].keywords.map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
  return new RegExp(`(?<!\\w)(${any})(?!\\w)`, 'i').test(text);
}

function gap(roleName, hoursPerWeek, weeks) {
  const role = found(catalog.roles.find((r) => r.name === roleName), 'Career role');
  const skills = Object.entries(role.requires).map(([name, required]) => {
    const skill = catalog.skills[name];
    const relevant = topics().filter((t) => covers(name, t.title));
    const completed = relevant.filter((t) => t.status === 'COMPLETED').map((t) => t.title);
    const minutes = sum(db.sessions.filter((s) => relevant.some((t) => t.id === s.topicId)));
    const started = relevant.filter((t) => t.status === 'IN_PROGRESS').length;
    const level = Math.min(3, Math.floor(completed.length + started / 2 + minutes / 240));
    const missing = Math.max(0, required - level);
    return {
      skill: name, level, required, gap: missing, hoursToClose: missing * skill.hoursPerLevel,
      completedTopics: completed, minutesStudied: minutes, suggestedTopics: skill.topics, resources: skill.resources,
    };
  }).sort((a, b) => b.gap - a.gap || b.required - a.required || a.skill.localeCompare(b.skill));

  const hoursNeeded = skills.reduce((n, a) => n + a.hoursToClose, 0);
  const hoursAvailable = hoursPerWeek * weeks;
  const steps = [], unscheduled = [];
  let used = 0;
  for (const a of skills.filter((x) => x.gap)) {
    const hours = Math.min(a.hoursToClose, hoursAvailable - used);
    if (hours <= 0) {
      unscheduled.push(a.skill);
      continue;
    }
    const firstWeek = Math.floor(used / hoursPerWeek) + 1;
    used += hours;
    steps.push({ skill: a.skill, firstWeek, lastWeek: Math.floor((used - 1) / hoursPerWeek) + 1, hours });
  }
  return {
    role: role.name, description: role.description, skills,
    plan: { steps, unscheduled, hoursNeeded, hoursAvailable, shortfallHours: Math.max(0, hoursNeeded - hoursAvailable) },
  };
}

// --- routes: each handler gets (id, body, query) ---

const drop = (list, item) => list.splice(list.indexOf(item), 1);

const ROUTES = [
  ['put', '/users/me', (_, b) => ({ ...b, id: 1, name: clean(b.name), email: 'demo@learntrack.dev' })],

  ['get', '/roadmaps', () => db.roadmaps.map(roadmapView)],
  ['post', '/roadmaps', (_, b) => {
    const r = { id: id(), ...roadmapFields(b), subjects: (b.subjects || []).map(newSubject) };
    db.roadmaps.push(r);
    return roadmapView(r);
  }],
  ['put', '/roadmaps/:id', (n, b) => roadmapView(Object.assign(findRoadmap(n), roadmapFields(b)))],
  ['delete', '/roadmaps/:id', (n) => void drop(db.roadmaps, findRoadmap(n))],
  ['post', '/roadmaps/:id/subjects', (n, b) => {
    const r = findRoadmap(n);
    r.subjects.push(newSubject(b, r.subjects.length));
    return roadmapView(r);
  }],
  ['put', '/subjects/:id', (n, b) => {
    const s = findSubject(n);
    s.title = title(b, 'subject');
    return roadmapView(db.roadmaps.find((r) => r.subjects.includes(s)));
  }],
  ['delete', '/subjects/:id', (n) => {
    const s = findSubject(n);
    const r = db.roadmaps.find((x) => x.subjects.includes(s));
    drop(r.subjects, s);
    return roadmapView(r);
  }],
  ['post', '/subjects/:id/topics', (n, b) => {
    const s = findSubject(n);
    s.topics.push(newTopic(b));
    return roadmapView(db.roadmaps.find((r) => r.subjects.includes(s)));
  }],
  ['put', '/topics/:id', (n, b) => {
    const t = findTopic(n);
    Object.assign(t, { title: title(b, 'topic'), priority: b.priority, targetDate: b.targetDate || null });
    return roadmapView(ownerOf(t));
  }],
  ['patch', '/topics/:id/status', (n, b) => {
    const t = findTopic(n);
    t.status = b.status;
    t.completedOn = b.status === 'COMPLETED' ? t.completedOn || today() : null;
    return roadmapView(ownerOf(t));
  }],
  ['delete', '/topics/:id', (n) => {
    const t = findTopic(n);
    const r = ownerOf(t);
    drop(subjects().find((s) => s.topics.includes(t)).topics, t);
    return roadmapView(r);
  }],
  ['post', '/topics/:id/resources', (n, b) => {
    const t = findTopic(n);
    t.resources.push(newResource(b));
    return roadmapView(ownerOf(t));
  }],
  ['delete', '/resources/:id', (n) => {
    const t = found(topics().find((x) => x.resources.some((r) => r.id === n)), 'Resource');
    t.resources = t.resources.filter((r) => r.id !== n);
    return roadmapView(ownerOf(t));
  }],

  ['get', '/sessions', () => db.sessions.map(sessionView).sort((a, b) => b.date.localeCompare(a.date) || b.startTime.localeCompare(a.startTime))],
  ['post', '/sessions', (_, b) => {
    const s = { id: id(), ...sessionFields(b) };
    db.sessions.push(s);
    return sessionView(s);
  }],
  ['put', '/sessions/:id', (n, b) => {
    const s = found(db.sessions.find((x) => x.id === n), 'Session');
    return sessionView(Object.assign(s, sessionFields(b, s)));
  }],
  ['delete', '/sessions/:id', (n) => void drop(db.sessions, found(db.sessions.find((s) => s.id === n), 'Session'))],

  ['get', '/goals', () => db.goals.map(goalView)],
  ['post', '/goals', (_, b) => {
    const g = { id: id(), ...goalFields(b) };
    db.goals.unshift(g);
    return goalView(g);
  }],
  ['put', '/goals/:id', (n, b) => goalView(Object.assign(found(db.goals.find((g) => g.id === n), 'Goal'), goalFields(b)))],
  ['delete', '/goals/:id', (n) => void drop(db.goals, found(db.goals.find((g) => g.id === n), 'Goal'))],

  ['get', '/analytics/summary', summary],
  ['get', '/analytics/daily', (_, __, q) => daily(Number(q.get('days')) || 84)],
  ['get', '/analytics/monthly', () => monthly(6)],
  ['get', '/achievements', milestones],
  ['get', '/skills/roles', () => catalog.roles],
  ['get', '/skills/gap', (_, __, q) => gap(q.get('role'), Number(q.get('hoursPerWeek')) || 10, Number(q.get('weeks')) || 12)],
].map(([method, path, run]) => ({ method, run, pattern: new RegExp(`^${path.replace(':id', '(\\d+)')}$`) }));

/** An axios adapter. */
export async function handle(config) {
  const [path, query] = config.url.split('?');
  for (const { method, pattern, run } of ROUTES) {
    const match = method === config.method && path.match(pattern);
    if (!match) continue;
    const before = JSON.stringify(db);
    try {
      const data = run(Number(match[1]), config.data ? JSON.parse(config.data) : {}, new URLSearchParams(query));
      save();
      // A copy, so the interface can't change the stored data by accident.
      return { data: data === undefined ? '' : JSON.parse(JSON.stringify(data)), status: 200, statusText: 'OK', headers: {}, config };
    } catch (e) {
      db = JSON.parse(before);
      throw e;
    }
  }
  throw new Failure(404, 'Not found');
}
