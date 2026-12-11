import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { handle, reset } from './server.js';
import { addDays, today } from '../lib/format.js';

const call = async (method, url, body) => (await handle({ method, url, data: body && JSON.stringify(body) })).data;
const fails = (status, ...args) => assert.rejects(call(...args), (e) => e.response.status === status);
test.beforeEach(reset);

test('skills.json matches the backend copy', () => {
  const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url)));
  assert.deepEqual(read('./skills.json'), read('../../../backend/src/main/resources/skills.json'));
});

test('sample data is complete and stays in the past', async () => {
  const sessions = await call('get', '/sessions');
  assert.ok(sessions.length > 60);
  assert.ok(sessions.every((s) => s.date < today() && s.roadmapId && s.durationMinutes > 0));
  const s = await call('get', '/analytics/summary');
  assert.ok(s.currentStreak >= 9);
  assert.equal((await call('get', '/analytics/daily?days=7')).length, 7);
  assert.equal((await call('get', '/analytics/monthly')).at(-1).month, today().slice(0, 7));
});

test('roadmap edits return the whole roadmap', async () => {
  const r = await call('post', '/roadmaps', { title: 'New', subjects: [{ title: 'A', topics: [{ title: 'One' }, { title: 'Two' }] }] });
  const t = r.subjects[0].topics[0].id;
  assert.equal((await call('patch', `/topics/${t}/status`, { status: 'COMPLETED' })).progressPercent, 50);
  await fails(400, 'post', `/topics/${t}/resources`, { title: 'x', url: 'javascript:alert(1)' });
  assert.equal((await call('delete', `/topics/${t}`)).totalTopics, 1);
  await call('delete', `/roadmaps/${r.id}`);
  await fails(404, 'put', `/roadmaps/${r.id}`, { title: 'x' });
});

test('session rules match the API', async () => {
  const at = (date, startTime, endTime, durationMinutes) => ({ date, startTime, endTime, durationMinutes });
  await fails(400, 'post', '/sessions', at(addDays(today(), 1), '09:00', '10:00'));
  await fails(400, 'post', '/sessions', at(today(), '10:00', '09:00'));
  await fails(400, 'post', '/sessions', at(today(), '09:00', '10:00', 90));
  assert.equal((await call('post', '/sessions', at(today(), '23:30', '00:15', 45))).durationMinutes, 45);
});

test('a session outlives its topic', async () => {
  const { topicId, topicTitle, id } = (await call('get', '/sessions'))[0];
  await call('delete', `/topics/${topicId}`);
  const after = (await call('get', '/sessions')).find((s) => s.id === id);
  assert.deepEqual([after.topicId, after.topicTitle], [null, topicTitle]);
});

test('skill gap counts whole words and fits the plan to the time', async () => {
  const gap = await call('get', '/skills/gap?role=Frontend%20Developer&hoursPerWeek=5&weeks=4');
  assert.equal(gap.skills.find((s) => s.skill === 'JavaScript').level, 0); // Java topics don't count
  assert.ok(gap.plan.shortfallHours > 0);
  assert.ok(gap.plan.steps.every((s) => s.lastWeek <= 4));
});
