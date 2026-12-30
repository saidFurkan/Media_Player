import assert from 'node:assert/strict';
import test from 'node:test';
import { formatTime } from '../src/player/format-time.ts';

const cases: [number, string][] = [
  [0, '0:00'],
  [9.9, '0:09'],
  [75, '1:15'],
  [3725, '1:02:05'],
  [NaN, '0:00'],
  [Infinity, '0:00'],
];
for (const [seconds, expected] of cases) {
  test(`formats ${seconds} seconds as ${expected}`, () => {
    assert.equal(formatTime(seconds), expected);
  });
}
