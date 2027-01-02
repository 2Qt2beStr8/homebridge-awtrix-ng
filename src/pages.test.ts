import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ClockError } from './client.js';
import type { Page } from './client.js';
import type { MessageSettings, ValueSettings } from './config.js';
import type { Reading } from './format.js';
import { iconImage } from './icons.js';
import { ClockPages, HOLD_MS, LIFETIME_MS, REPEAT_MS, toPage } from './pages.js';

const format = { language: 'en', fahrenheit: false } as const;
const value = (page: string, extra: Partial<ValueSettings> = {}): ValueSettings => ({
  page, title: page, source: page, label: undefined, ownText: undefined, durationMs: undefined, color: undefined, icon: undefined, clocks: undefined, condition: undefined, ...extra,
});
const temperature = (number: number): Reading => ({ type: 'CurrentTemperature', service: 'TemperatureSensor', value: number, unit: 'celsius' });

const never = (): boolean => false;

function setup(values: ValueSettings[], messages: MessageSettings[] = []) {
  const shown: [string, Page][] = [];
  const removed: string[] = [];
  const warnings: string[] = [];
  const notes: string[] = [];
  const state: { error: Error | undefined } = { error: undefined };
  const client = {
    showPage: async (name: string, page: Page): Promise<void> => {
      if (state.error) {
        throw state.error;
      }
      shown.push([name, page]);
    },
    removePage: async (name: string): Promise<void> => {
      if (state.error) {
        throw state.error;
      }
      removed.push(name);
    },
  };
  return { shown, removed, notes, warnings, state, pages: new ClockPages(client, values, messages, format, { warn: message => warnings.push(message), debug: message => notes.push(message) }) };
}

test('sends a page when the value changes, and again before the clock removes it', async () => {
  const { shown, pages } = setup([value('kitchen', { label: 'Kitchen', color: '#00AAFF', icon: { kind: 'stored', name: 'thermometer' } })]);
  await pages.update(() => temperature(21.5), never, 0);
  await pages.update(() => temperature(21.5), never, 5_000);
  await pages.update(() => temperature(21.52), never, 10_000);
  assert.deepEqual(shown, [['kitchen', { text: 'Kitchen 21.5°C', repeat: 1, lifetimeMs: LIFETIME_MS, textColor: '#00AAFF', icon: 'thermometer' }]]);
  await pages.update(() => temperature(22), never, 15_000);
  assert.equal(shown.length, 2);
  await pages.update(() => temperature(22), never, 15_000 + REPEAT_MS);
  assert.equal(shown.length, 3);
  assert.ok(REPEAT_MS * 2 < LIFETIME_MS, 'one lost request must not remove the page');
});

test('an own text is shown instead of the name and the value', () => {
  const page = toPage(value('fridge', { label: 'Fridge', ownText: 'Fridge too warm!' }), { type: 'LeakDetected', service: 'LeakSensor', value: 1 }, format);
  assert.equal(page?.text, 'Fridge too warm!');
  assert.equal(page?.durationMs, undefined);
  assert.equal(toPage(value('fridge', { durationMs: 20_000 }), { type: 'LeakDetected', service: 'LeakSensor', value: 1 }, format)?.durationMs, 20_000);
});

test('does not send a value that is not known', async () => {
  const { shown, pages } = setup([value('a'), value('b')]);
  await pages.update(source => source === 'b' ? temperature(1) : undefined, never, 0);
  assert.deepEqual(shown.map(([name]) => name), ['b']);
});

test('tries again after a failure, and reports a refused page once', async () => {
  const { shown, warnings, state, pages } = setup([value('a'), value('b')]);
  state.error = new ClockError('offline', 'no answer');
  await pages.update(() => temperature(1), never, 0);
  assert.deepEqual(warnings, []);
  state.error = new ClockError('refused', 'storage full');
  await pages.update(() => temperature(1), never, 5_000);
  await pages.update(() => temperature(1), never, 10_000);
  assert.deepEqual(warnings, ['Value "a" cannot be shown: storage full.', 'Value "b" cannot be shown: storage full.']);
  state.error = undefined;
  await pages.update(() => temperature(2), never, 15_000);
  assert.equal(shown.length, 0, 'a refused page is not sent again every few seconds');
  await pages.update(() => temperature(2), never, 10_000 + REPEAT_MS);
  assert.equal(shown.length, 2);
});

test('sends the icon that fits, and a new one when only the icon changes', async () => {
  const { shown, pages } = setup([value('auto', { icon: { kind: 'auto' } }), value('bell', { icon: { kind: 'builtin', name: 'bell' } }), value('none')]);
  await pages.update(() => ({ type: 'ContactSensorState', service: 'ContactSensor', value: 0 }), never, 0);
  assert.deepEqual(shown.map(([, page]) => page.icon), [iconImage('door-closed'), iconImage('bell'), undefined]);
  await pages.update(() => ({ type: 'BatteryLevel', service: 'Battery', value: 20.4, unit: 'percentage' }), never, 5_000);
  await pages.update(() => ({ type: 'BatteryLevel', service: 'Battery', value: 20, unit: 'percentage' }), never, 10_000);
  assert.deepEqual(shown.slice(3).map(([name, page]) => [name, page.text, page.icon === iconImage('battery-low')]), [
    ['auto', '20%', false], ['bell', '20%', false], ['none', '20%', false], ['auto', '20%', true],
  ]);
});

test('shows a page only while its condition is met', async () => {
  const { shown, removed, state, pages } = setup([value('door', { condition: { kind: 'active' } }), value('kitchen')]);
  const door = (open: number) => (source: string): Reading => source === 'door'
    ? { type: 'ContactSensorState', service: 'ContactSensor', value: open }
    : temperature(20);
  // At the start, a page from before a restart is removed, once.
  await pages.update(door(0), never, 0);
  await pages.update(door(0), never, 5_000);
  assert.deepEqual([shown.map(([name]) => name), removed], [['kitchen'], ['door']]);
  await pages.update(door(1), never, 10_000);
  assert.deepEqual(shown.at(-1)?.[1].text, 'open');
  // The clock does not answer: the page is removed as soon as it does.
  state.error = new ClockError('offline', 'no answer');
  await pages.update(door(0), never, 15_000);
  state.error = undefined;
  await pages.update(door(0), never, 20_000);
  assert.deepEqual(removed, ['door', 'door']);
  await pages.update(door(1), never, 25_000);
  assert.equal(shown.length, 3);
});

test('a value that moves around its limit keeps its page for a while', async () => {
  const { shown, removed, pages } = setup([value('power', { condition: { kind: 'above', limit: 20 } })]);
  await pages.update(() => temperature(21), never, 0);
  await pages.update(() => temperature(19), never, 5_000);
  await pages.update(() => temperature(19), never, HOLD_MS - 1);
  assert.deepEqual([shown.length, removed], [2, []]);
  await pages.update(() => temperature(19), never, HOLD_MS);
  assert.deepEqual(removed, ['power']);
  await pages.update(() => undefined, never, HOLD_MS + 5_000);
  assert.equal(shown.length, 2);
});

test('a message stays as a page until its switch is turned off', async () => {
  const message: MessageSettings = {
    name: 'Laundry', text: 'Laundry is done', color: '#00FF00', icon: { kind: 'builtin', name: 'bell' }, sound: 'ding', durationMs: 5_000,
    important: true, stay: true, page: 'hb-laundry', clocks: undefined,
  };
  const { shown, removed, pages } = setup([value('kitchen')], [message]);
  await pages.update(() => temperature(20), () => true, 0);
  assert.deepEqual(shown[0], ['hb-laundry', { text: 'Laundry is done', repeat: 1, textColor: '#00FF00', icon: iconImage('bell'), lifetimeMs: LIFETIME_MS }]);
  await pages.update(() => temperature(20), () => true, REPEAT_MS);
  assert.equal(shown.length, 4);
  await pages.update(() => temperature(20), never, REPEAT_MS + 5_000);
  assert.deepEqual(removed, ['hb-laundry']);
});

test('the debug log says once why a page is shown or not', async () => {
  const { notes, pages } = setup([value('Freezer', { condition: { kind: 'above', limit: 20 } })]);
  await pages.update(() => undefined, never, 0);
  await pages.update(() => temperature(18), never, 5_000);
  await pages.update(() => temperature(18), never, 10_000);
  await pages.update(() => temperature(21), never, 15_000);
  await pages.update(() => temperature(21), never, 15_000 + REPEAT_MS);
  assert.deepEqual(notes.map(line => line.replace(/ Homebridge has.*/, '')), [
    'Value "Freezer" is not shown:', 'Value "Freezer" is not shown: "When to show it" does not apply (18°C).', 'Value "Freezer" is shown: 21°C',
  ]);
});
