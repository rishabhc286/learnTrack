import { addDays, parseDate, today } from '../lib/format.js';

/** Twelve weeks of sample study, ending today. The same plan as DemoData.java. */
export function seed() {
  let lastId = 0;
  const id = () => ++lastId;
  const now = today();
  const day = (n) => (n === undefined ? null : addDays(now, n));

  const topic = (title, status, priority, when, link) => ({
    id: id(),
    title,
    status,
    priority,
    targetDate: status === 'COMPLETED' ? null : day(when),
    completedOn: status === 'COMPLETED' ? day(when) : null,
    resources: link ? [{ id: id(), title: link[0], url: link[1], type: 'DOCUMENTATION' }] : [],
  });
  const done = (title, ago, priority = 'HIGH') => topic(title, 'COMPLETED', priority, -ago);
  const doing = (title, due, priority, link) => topic(title, 'IN_PROGRESS', priority, due, link);
  const todo = (title, due, priority = 'HIGH') => topic(title, 'NOT_STARTED', priority, due);
  const roadmap = (title, description, weeks, subjects) => ({
    id: id(),
    title,
    description,
    targetDate: day(weeks * 7),
    subjects: Object.entries(subjects).map(([name, topics], orderIndex) => ({ id: id(), title: name, orderIndex, topics })),
  });

  const streams = doing('Streams and lambdas', -2, 'HIGH', ['Dev.java: the Stream API', 'https://dev.java/learn/api/streams/']);
  const security = doing('Spring Security and JWT', 4, 'HIGH', ['Spring Security reference', 'https://docs.spring.io/spring-security/reference/']);
  const sql = done('SQL joins and grouping', 12);
  const lists = done('Linked lists', 28, 'MEDIUM');
  const stacks = doing('Stacks and queues', 1, 'MEDIUM');
  const scheduling = doing('CPU scheduling', 6, 'HIGH');

  const roadmaps = [
    roadmap('Java backend', 'From core Java to a deployed Spring Boot service.', 9, {
      'Core Java': [done('OOP, classes and interfaces', 70), done('Collections and generics', 58), done('Exception handling', 51, 'MEDIUM'), streams],
      'Spring Boot': [done('Dependency injection', 33), done('REST controllers and validation', 20), security, todo('Testing with JUnit and Mockito', 16, 'MEDIUM')],
      Databases: [sql, todo('PostgreSQL indexes', 11, 'MEDIUM'), todo('JPA and Hibernate mapping', 20), todo('Docker basics', undefined, 'LOW')],
    }),
    roadmap('Data structures and algorithms', 'Placement preparation, one pattern at a time.', 14, {
      'Linear structures': [done('Arrays and two pointers', 45), lists, stacks],
      'Trees and graphs': [todo('Binary search trees', 9), todo('BFS and DFS', 23), todo('Dynamic programming')],
    }),
    roadmap('Operating systems (semester 5)', null, 5, {
      'Unit 1': [done('Processes and threads', 15, 'MEDIUM'), scheduling, todo('Deadlocks', 13, 'MEDIUM')],
    }),
  ];

  // Fixed seed, so every visitor sees the same history.
  let state = 36;
  const random = (n) => {
    state = (state * 16807) % 2147483647;
    return state % n;
  };
  const pad = (n) => String(n).padStart(2, '0');
  const time = (min) => `${pad(Math.floor(min / 60) % 24)}:${pad(min % 60)}`;
  const studied = [streams, security, stacks, scheduling, sql, lists];
  const notes = ['Worked through the examples, redo the last two.', 'Made notes, need more practice.', null, null, 'Finally clicked after drawing it out.', 'Revision before the lab.', null];
  const sessions = [];
  // Yesterday is the latest: today is the visitor's to fill.
  for (let back = 84; back >= 1; back--) {
    const date = day(-back);
    const friday = parseDate(date).getDay() === 5;
    if (back > 9 && random(100) < (friday ? 55 : 28)) continue;
    const count = random(100) < 45 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const start = (i ? 21 : random(2) ? 7 : 18) * 60 + random(2) * 30;
      const minutes = 35 + random(6) * 15;
      const t = studied[random(studied.length)];
      sessions.push({
        id: id(), topicId: t.id, topicTitle: t.title, date, startTime: time(start), endTime: time(start + minutes),
        durationMinutes: minutes, notes: notes[random(notes.length)],
      });
    }
  }

  const goal = (title, priority, progress, due) => ({ id: id(), title, description: null, priority, progress, targetDate: day(due) });
  const goals = [
    goal('Finish Spring Security before the mini project review', 'HIGH', 60, 8),
    goal('Solve 60 array and linked list problems', 'MEDIUM', 75, 21),
    goal('Clear the Oracle Java quiz', 'LOW', 100, -10),
  ];
  return { lastId, roadmaps, sessions, goals, awards: {} };
}
