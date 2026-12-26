import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fromPercent, toPercent } from './clock.js';

test('every percentage survives the way to the clock and back', () => {
  for (let percent = 1; percent <= 100; percent += 1) {
    assert.equal(toPercent(fromPercent(percent)), percent);
  }
  assert.equal(fromPercent(100), 255);
  assert.equal(toPercent(0), 1);
});
