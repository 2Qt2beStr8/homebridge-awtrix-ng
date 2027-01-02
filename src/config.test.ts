import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { homeName, parseAddress, readSettings } from './config.js';
import { ICON_NAMES } from './icons.js';
import { PLATFORM_NAME } from './settings.js';

const read = (config: Record<string, unknown>) => readSettings({ platform: 'AwtrixNG', ...config });
const clock = { name: 'Kitchen', host: '192.168.1.20' };

test('reads addresses in the forms that people enter', () => {
  assert.deepEqual(parseAddress(' 192.168.1.20 '), { host: '192.168.1.20', port: 80 });
  assert.deepEqual(parseAddress('http://192.168.1.20/'), { host: '192.168.1.20', port: 80 });
  assert.deepEqual(parseAddress('awtrix.local:8080'), { host: 'awtrix.local', port: 8080 });
  assert.deepEqual(parseAddress('[fe80::1]'), { host: 'fe80::1', port: 80 });
  for (const wrong of ['', 'https://192.168.1.20', 'my clock', 'admin@192.168.1.20', '192.168.1.999', '192.168.1.20:99999']) {
    assert.equal(parseAddress(wrong), undefined, wrong);
  }
});

test('makes names that HomeKit accepts', () => {
  assert.equal(homeName('Tür offen!'), 'Tür offen');
  assert.equal(homeName('🔔 Front  door 🔔'), 'Front door');
  assert.equal(homeName('🔔'), '');
});

test('uses sensible defaults', () => {
  const { clocks, messages, problems, quietHours } = read({ clocks: [clock], messages: [{ name: 'Door', text: 'Ding' }] });
  assert.deepEqual(problems, []);
  assert.equal(quietHours, undefined);
  assert.deepEqual(clocks, [{
    name: 'Kitchen', address: { host: '192.168.1.20', port: 80 }, login: undefined, brightness: true, sensors: true, lightLevel: false,
  }]);
  assert.deepEqual(messages, [{
    name: 'Door', text: 'Ding', color: undefined, icon: undefined, sound: undefined, durationMs: undefined, important: false, stay: false, page: messages[0]?.page ?? '', clocks: undefined,
  }]);
});

test('reads all fields of a message', () => {
  const { messages, problems } = read({
    clocks: [clock],
    messages: [
      { name: 'A', text: 'a', color: '#FF0000', icon: 1234, sound: 'chime', duration: 10, important: true, clocks: 'Kitchen' },
      { name: 'B', text: 'b', color: 'custom', customColor: 'f80', clocks: ['Kitchen'] },
    ],
  });
  assert.deepEqual(problems, []);
  assert.deepEqual(messages[0], {
    name: 'A', text: 'a', color: '#FF0000', icon: { kind: 'stored', name: '1234' }, sound: 'chime', durationMs: 10_000, important: true, clocks: ['Kitchen'], stay: false, page: messages[0]?.page,
  });
  assert.match(messages[0]?.page ?? '', /^hb-a-[0-9a-f]{6}$/);
  assert.equal(messages[1]?.color, '#F80');
  assert.deepEqual(messages[1]?.clocks, ['Kitchen']);
});

test('reports wrong entries and notes that the list is incomplete', () => {
  const settings = read({
    clocks: [clock, { name: 'Kitchen', host: '192.168.1.21' }, { name: 'Hall' }, { name: 'Bath', host: 'my clock' }],
    messages: [
      { name: 'Door' },
      { name: 'Post', text: 'Post', color: 'reddish', duration: -5, clocks: 'Kitchen, Attic' },
      { name: 'Post', text: 'again' },
    ],
    quietHours: { start: '22:00' },
  });
  assert.equal(settings.clocks.length, 1);
  assert.equal(settings.clocksComplete, false);
  assert.equal(settings.messages.length, 1);
  assert.equal(settings.messagesComplete, false);
  assert.equal(settings.quietHours, undefined);
  assert.deepEqual(settings.problems, [
    'Clock "Kitchen": there is already a clock with this name.',
    'Clock "Hall": the IP address is missing. Example: 192.168.1.20',
    'Clock "Bath": "my clock" is not a valid address. Example: 192.168.1.20',
    'Message "Door": the text is missing.',
    'Message "Post": "reddish" is not a color. Example: #FF8800. The text color of the clock is used.',
    'Message "Post": the duration must be between 1 and 3600 seconds. It is ignored.',
    'Message "Post": there is no clock called "Attic".',
    'Message "Post": there is already a message with this name.',
    'Quiet hours: enter two different times, for example 22:00 and 07:00. The quiet hours are off.',
  ]);
});

test('reads the choice of an icon', () => {
  const icon = (extra: Record<string, unknown>) => read({ clocks: [clock], messages: [{ name: 'A', text: 'a', ...extra }] }).messages[0]?.icon;
  assert.equal(icon({}), undefined);
  assert.equal(icon({ icon: 'none' }), undefined);
  assert.equal(icon({ icon: 'custom' }), undefined);
  assert.deepEqual(icon({ icon: 'bell' }), { kind: 'builtin', name: 'bell' });
  assert.deepEqual(icon({ icon: 'custom', customIcon: 'bell' }), { kind: 'stored', name: 'bell' });
  const value = (extra: Record<string, unknown>) => read({ values: [{ title: 'A', source: 'a', ...extra }] }).values[0]?.icon;
  assert.deepEqual(value({}), { kind: 'auto' });
  assert.deepEqual(value({ icon: 'auto' }), { kind: 'auto' });
  assert.equal(value({ icon: 'none' }), undefined);
});

test('reads values and gives every page a valid name', () => {
  const { values, format, problems } = read({
    clocks: [clock],
    language: 'de',
    temperatureUnit: 'fahrenheit',
    values: [
      { title: 'Küche: Current Temperature', label: 'Küche', source: 'A/1/8/CurrentTemperature', color: '#00CCFF', icon: 'thermo', clocks: 'Kitchen' },
      { title: '🔥', source: 'A/2/8/CurrentTemperature' },
      { title: 'Again', source: 'A/1/8/CurrentTemperature' },
      { title: 'Küche: Current Temperature', source: 'A/1/8/CurrentTemperature' },
      { title: 'By hand' },
      { color: 'default' },
    ],
  });
  assert.deepEqual(format, { language: 'de', fahrenheit: true });
  assert.deepEqual(problems, [
    'Value "Küche: Current Temperature": this value is already in the settings.',
    'Value "By hand": choose it from the list at the top of the plugin settings.',
  ]);
  assert.deepEqual(values[0], {
    page: values[0]?.page, title: 'Küche: Current Temperature', source: 'A/1/8/CurrentTemperature', label: 'Küche', ownText: undefined, durationMs: undefined, color: '#00CCFF', icon: { kind: 'stored', name: 'thermo' }, clocks: ['Kitchen'], condition: undefined,
  });
  assert.match(values[0]?.page ?? '', /^hb-kueche-current-tempe-[0-9a-f]{6}$/);
  assert.match(values[1]?.page ?? '', /^hb-[0-9a-f]{6}$/);
  assert.equal(new Set(values.map(value => value.page)).size, 3);
});

test('ignores empty rows and empty fields of the settings page', () => {
  const settings = read({
    clocks: [clock, { brightness: true, sensors: true }],
    messages: [{ color: 'default', important: false }],
    quietHours: { start: '', end: '' },
  });
  assert.deepEqual(settings.problems, []);
  assert.equal(settings.clocks.length, 1);
  assert.equal(settings.messages.length, 0);
  assert.equal(settings.clocksComplete && settings.messagesComplete, true);
});

test('survives settings of the wrong type', () => {
  assert.deepEqual(read({ clocks: 'x', messages: { a: 1 }, quietHours: 5 }).problems, []);
  assert.deepEqual(read({}).clocks, []);
});

test('the settings page offers what the plugin reads', () => {
  const schema = JSON.parse(readFileSync(new URL('../config.schema.json', import.meta.url), 'utf8')) as {
    pluginAlias: string;
    schema: { properties: Record<'messages' | 'values', { items: { properties: Record<'color' | 'icon', { default: string; oneOf: { enum: string[] }[] }> } }> };
  };
  assert.equal(schema.pluginAlias, PLATFORM_NAME);
  for (const color of schema.schema.properties.messages.items.properties.color.oneOf.flatMap(item => item.enum)) {
    const { problems } = read({ clocks: [clock], messages: [{ name: 'A', text: 'a', color, customColor: '#123456' }] });
    assert.deepEqual(problems, [], color);
  }
  for (const [kind, others] of [['messages', ['none', 'custom']], ['values', ['auto', 'none', 'custom']]] as const) {
    const offered = schema.schema.properties[kind].items.properties.icon.oneOf.flatMap(item => item.enum);
    assert.deepEqual(offered.toSorted(), [...others, ...ICON_NAMES].toSorted(), kind);
    assert.equal(schema.schema.properties[kind].items.properties.icon.default, others[0]);
  }
});

test('shows the name in front of a value unless it is turned off', () => {
  const entry = { title: 'Kitchen: Temperature', label: 'Kitchen', source: 'A/1/8/CurrentTemperature' };
  const label = (extra: object) => readSettings({ platform: 'AwtrixNG', values: [{ ...entry, ...extra }] }).values[0]?.label;
  assert.equal(label({}), 'Kitchen');
  assert.equal(label({ showLabel: true }), 'Kitchen');
  assert.equal(label({ showLabel: false }), undefined);
});

test('every list of the settings page has one wrapper, otherwise Homebridge spreads its fields over the entries', () => {
  type Item = string | { type?: string; expandable?: boolean; expanded?: boolean; items?: Item[] };
  const { layout } = JSON.parse(readFileSync(new URL('../config.schema.json', import.meta.url), 'utf8')) as { layout: Item[] };
  const sections = layout.filter(item => typeof item !== 'string').filter(item => item.type === 'fieldset');
  const lists = sections.flatMap(section => (section.items ?? []).filter(item => typeof item !== 'string' && item.type === 'array').map(list => ({ section, list })));
  assert.equal(lists.length, 3);
  for (const { section, list } of lists) {
    // Each list sits in a section that is closed at first.
    assert.deepEqual([section.expandable, section.expanded], [true, false]);
    assert.ok(typeof list !== 'string');
    assert.deepEqual(list.items?.map(item => typeof item === 'string' ? item : item.type), ['div']);
  }
});

test('reads when a value is shown', () => {
  const read = (extra: object) => readSettings({ platform: 'AwtrixNG', values: [{ title: 'Kitchen', source: 'a', ...extra }] });
  assert.equal(read({}).values[0]?.condition, undefined);
  assert.equal(read({ showWhen: 'always', limit: 5 }).values[0]?.condition, undefined);
  assert.deepEqual(read({ showWhen: 'active' }).values[0]?.condition, { kind: 'active' });
  assert.deepEqual(read({ showWhen: 'below', limit: 0 }).values[0]?.condition, { kind: 'below', limit: 0 });
  assert.deepEqual(read({ showWhen: 'above', limit: '2,5' }).values[0]?.condition, { kind: 'above', limit: 2.5 });
  const missing = read({ showWhen: 'above' });
  assert.equal(missing.values[0]?.condition, undefined);
  assert.match(missing.problems[0] ?? '', /the limit is missing/);
});

test('has a German settings form with the same fields as the English one', () => {
  const read = (path: string): unknown => JSON.parse(readFileSync(new URL(`../${path}`, import.meta.url), 'utf8'));
  const texts = new Set(['title', 'description', 'placeholder', 'buttonText', 'headerDisplay']);
  /** The form without everything that is translated. A field that is missing in one of the files makes them different. */
  const shape = (value: unknown): unknown => Array.isArray(value)
    ? value.map(shape)
    : typeof value === 'object' && value !== null
      ? Object.fromEntries(Object.entries(value).map(([key, item]) => [key, texts.has(key) && typeof item === 'string' ? '' : shape(item)]))
      : value;
  assert.deepEqual(shape(read('i18n/config.schema.de.json')), shape(read('config.schema.json')));
});
