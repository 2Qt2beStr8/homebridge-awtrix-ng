import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isActive, isMet } from './condition.js';
import type { Reading } from './format.js';

const reading = (type: string, value: Reading['value'], unit?: string): Reading => ({ type, service: '', value, unit });

test('knows which states mean that something is up', () => {
  for (const [type, value, expected] of [
    ['ContactSensorState', 1, true], ['ContactSensorState', 0, false],
    ['CurrentDoorState', 0, true], ['CurrentDoorState', 1, false], ['CurrentDoorState', 4, true],
    ['LockCurrentState', 0, true], ['LockCurrentState', 1, false], ['LockCurrentState', 2, true],
    ['StatusLowBattery', 1, true], ['StatusLowBattery', 0, false],
    ['MotionDetected', true, true], ['MotionDetected', false, false], ['On', true, true], ['LeakDetected', 1, true],
    ['CurrentHeaterCoolerState', 1, false], ['CurrentHeaterCoolerState', 2, true],
    ['SecuritySystemCurrentState', 0, false], ['SecuritySystemCurrentState', 4, true], ['SecuritySystemTargetState', 3, false],
    ['AirQuality', 2, false], ['AirQuality', 5, true], ['On', null, undefined], ['On', undefined, undefined],
  ] as const) {
    assert.equal(isActive(reading(type, value)), expected, `${type} ${value}`);
  }
});

test('compares with the limit in the unit that the clock shows', () => {
  const warm = reading('CurrentTemperature', 25, 'celsius');
  assert.equal(isMet({ kind: 'above', limit: 24.9 }, warm, false), true);
  assert.equal(isMet({ kind: 'above', limit: 25 }, warm, false), false);
  assert.equal(isMet({ kind: 'below', limit: 25 }, warm, false), false);
  assert.equal(isMet({ kind: 'above', limit: 76 }, warm, true), true);
  assert.equal(isMet({ kind: 'above', limit: 78 }, warm, true), false);
  assert.equal(isMet({ kind: 'below', limit: 1 }, reading('CurrentTemperature', 0, 'celsius'), false), true);
  assert.equal(isMet({ kind: 'below', limit: 20 }, reading('BatteryLevel', null, 'percentage'), false), undefined);
  assert.equal(isMet({ kind: 'above', limit: 20 }, reading('Custom', 'text'), false), undefined);
  assert.equal(isMet({ kind: 'inactive' }, reading('ContactSensorState', 0), false), true);
});
