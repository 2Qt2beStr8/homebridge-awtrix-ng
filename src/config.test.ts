import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { homeName, parseAddress, readSettings } from './config.js';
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
    name: 'Door', text: 'Ding', color: undefined, icon: undefined, sound: undefined, durationMs: undefined, important: false, clocks: undefined,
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
    name: 'A', text: 'a', color: '#FF0000', icon: '1234', sound: 'chime', durationMs: 10_000, important: true, clocks: ['Kitchen'],
  });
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
    schema: { properties: { messages: { items: { properties: { color: { oneOf: { enum: string[] }[] } } } } } };
  };
  assert.equal(schema.pluginAlias, PLATFORM_NAME);
  for (const color of schema.schema.properties.messages.items.properties.color.oneOf.flatMap(item => item.enum)) {
    const { problems } = read({ clocks: [clock], messages: [{ name: 'A', text: 'a', color, customColor: '#123456' }] });
    assert.deepEqual(problems, [], color);
  }
});
