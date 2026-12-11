import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays, daysBetween, due, duration, monday, stopwatch, toMinutes } from './format.js';

test('days cross months and leap years', () => {
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(addDays('2026-01-01', -1), '2025-12-31');
  assert.equal(daysBetween('2026-03-01', '2026-04-01'), 31);
});

test('weeks start on Monday', () => {
  assert.equal(monday('2026-12-13'), '2026-12-07'); // a Sunday
  assert.equal(monday('2026-12-07'), '2026-12-07');
});

test('durations', () => {
  assert.equal(duration(0), '0m');
  assert.equal(duration(60), '1h');
  assert.equal(duration(95), '1h 35m');
  assert.equal(stopwatch(65_000), '01:05');
  assert.equal(stopwatch(3_600_000), '1:00:00');
  assert.equal(toMinutes('09:30:00'), 570);
});

test('due labels', () => {
  const now = '2026-12-11';
  assert.deepEqual(due('2026-12-10', now), { late: true, text: '1 day late' });
  assert.equal(due('2026-12-11', now).text, 'Due today');
  assert.equal(due('2026-12-14', now).text, 'Due Monday');
  assert.equal(due(null, now), null);
});
