import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isQuiet, parseTime } from './quiet-hours.js';

const at = (time: string): Date => new Date(`2026-12-26T${time}:00`);

test('reads times', () => {
  assert.equal(parseTime('22:30'), 1350);
  assert.equal(parseTime(' 7:05 '), 425);
  for (const wrong of ['', '24:00', '12:60', '12', '12:5', 'noon']) {
    assert.equal(parseTime(wrong), undefined, wrong);
  }
});

test('knows quiet hours that go past midnight', () => {
  const night = { start: 22 * 60, end: 7 * 60 };
  assert.equal(isQuiet(night, at('21:59')), false);
  assert.equal(isQuiet(night, at('22:00')), true);
  assert.equal(isQuiet(night, at('00:00')), true);
  assert.equal(isQuiet(night, at('06:59')), true);
  assert.equal(isQuiet(night, at('07:00')), false);
});

test('knows quiet hours within one day', () => {
  const nap = { start: 13 * 60, end: 15 * 60 };
  assert.equal(isQuiet(nap, at('12:59')), false);
  assert.equal(isQuiet(nap, at('13:00')), true);
  assert.equal(isQuiet(nap, at('15:00')), false);
  assert.equal(isQuiet(undefined, at('14:00')), false);
});
