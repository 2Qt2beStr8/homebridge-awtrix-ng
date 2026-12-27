import type { Reading } from './format.js';

/** When a value is shown. "above" and "below" compare with the limit, in the unit that the clock shows. */
export type Condition =
  | { kind: 'active' }
  | { kind: 'inactive' }
  | { kind: 'above'; limit: number }
  | { kind: 'below'; limit: number };

/** HomeKit states that mean "something is up", for types where this is not simply every value except 0. */
const ACTIVE_STATES: Record<string, number[]> = {
  AirQuality: [4, 5],
  ChargingState: [1],
  CurrentDoorState: [0, 2, 3, 4],
  TargetDoorState: [0],
  CurrentHeaterCoolerState: [2, 3],
  LockCurrentState: [0, 2, 3],
  LockTargetState: [0],
  SecuritySystemCurrentState: [4],
  SecuritySystemTargetState: [0, 1, 2],
};

/** Open, on, motion, smoke, low battery and so on. Undefined if there is no value. */
export function isActive({ type, value }: Reading): boolean | undefined {
  if (value === null || value === undefined || value === '') {
    return undefined;
  }
  const states = ACTIVE_STATES[type];
  return states ? states.includes(Number(value)) : typeof value === 'string' || Number(value) !== 0;
}

/** Undefined if there is no value, or if it cannot be compared with a number. */
export function isMet(condition: Condition, reading: Reading, fahrenheit: boolean): boolean | undefined {
  const active = isActive(reading);
  if (active === undefined) {
    return undefined;
  }
  if (condition.kind === 'active' || condition.kind === 'inactive') {
    return active === (condition.kind === 'active');
  }
  const number = typeof reading.value === 'string' ? NaN : Number(reading.value);
  if (Number.isNaN(number)) {
    return undefined;
  }
  const shown = fahrenheit && reading.unit === 'celsius' ? number * 9 / 5 + 32 : number;
  return condition.kind === 'above' ? shown > condition.limit : shown < condition.limit;
}
