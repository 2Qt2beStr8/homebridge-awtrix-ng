import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { TestContext } from 'node:test';
import { ClockPages } from './pages.js';
import { FakeHomebridge, until } from './testing/fake-api.js';
import { FakeClock } from './testing/fake-clock.js';
import { FakeHome } from './testing/fake-home.js';

async function setup(t: TestContext, board: 'tc001' | 'tc002' = 'tc001'): Promise<{ clock: FakeClock; home: FakeHomebridge }> {
  const clock = await FakeClock.start('a4cf12ab34cd', board);
  const home = new FakeHomebridge();
  t.after(async () => {
    home.stop();
    await clock.stop();
  });
  return { clock, home };
}

const connected = (home: FakeHomebridge, name = 'Kitchen') => until(() => home.lines.some(line => line.startsWith(`info: ${name}: connected`)), `${name} connects`);
const noQuietHours = { start: '00:00', end: '00:01' };
/** Quiet hours that are active right now, whatever the time is. */
const quietNow = (): { start: string; end: string } => {
  const text = (offset: number): string => {
    const time = new Date(Date.now() + offset * 3_600_000);
    return `${time.getHours()}:${String(time.getMinutes()).padStart(2, '0')}`;
  };
  return { start: text(-2), end: text(2) };
};

test('shows a TC001 as a light with temperature and humidity', async t => {
  const { clock, home } = await setup(t);
  home.start({ clocks: [{ name: 'Kitchen', host: clock.host }] });
  await connected(home);

  assert.deepEqual(home.names(), ['Kitchen']);
  assert.equal(await home.read('Kitchen', 'Lightbulb', 'On'), true);
  assert.equal(await home.read('Kitchen', 'Lightbulb', 'Brightness'), 47);
  assert.equal(await home.read('Kitchen', 'TemperatureSensor', 'CurrentTemperature'), 21.5);
  assert.equal(await home.read('Kitchen', 'HumiditySensor', 'CurrentRelativeHumidity'), 42);
  assert.equal(await home.read('Kitchen', 'AccessoryInformation', 'SerialNumber'), 'a4cf12ab34cd');
  assert.equal(await home.read('Kitchen', 'AccessoryInformation', 'FirmwareRevision'), '1.3.0');
  assert.throws(() => home.characteristic('Kitchen', 'LightSensor', 'CurrentAmbientLightLevel'));
});

test('goes on sending pages after an unexpected error', async t => {
  const { clock, home } = await setup(t);
  let calls = 0;
  t.mock.method(ClockPages.prototype, 'update', async () => {
    calls += 1;
    throw new Error('boom');
  });
  home.start({ clocks: [{ name: 'Kitchen', host: clock.host }], messages: [{ name: 'Door', text: 'Ding', stay: true }] });
  await connected(home);
  // A switch that changes updates the pages right away.
  await home.write('Door', 'Switch', 'On', true);
  await until(() => calls > 0, 'the pages are updated');
  await home.write('Door', 'Switch', 'On', false);
  await until(() => calls > 1, 'the pages are tried again');
  assert.equal(home.lines.filter(line => line.includes('the pages could not be updated: boom')).length, 1);
});

test('shows a TC002 without sensors', async t => {
  const { clock, home } = await setup(t, 'tc002');
  home.start({ clocks: [{ name: 'Kitchen', host: clock.host, lightLevel: true }] });
  await connected(home);
  assert.equal(await home.read('Kitchen', 'AccessoryInformation', 'Model'), 'Ulanzi TC002');
  for (const service of ['TemperatureSensor', 'HumiditySensor', 'LightSensor'] as const) {
    assert.throws(() => home.characteristic('Kitchen', service, 'Name'), service);
  }
});

test('switches the display and sets the brightness', async t => {
  const { clock, home } = await setup(t);
  home.start({ clocks: [{ name: 'Kitchen', host: clock.host }] });
  await connected(home);
  await home.write('Kitchen', 'Lightbulb', 'On', false);
  assert.equal(clock.power, false);
  await home.write('Kitchen', 'Lightbulb', 'On', true);
  await home.write('Kitchen', 'Lightbulb', 'Brightness', 50);
  assert.equal(clock.power, true);
  assert.equal(clock.brightness, 128);
  await home.write('Kitchen', 'Lightbulb', 'Brightness', 0);
  assert.equal(clock.power, false);
  assert.equal(clock.brightness, 128);
});

test('changes nothing on a clock by itself, and no saved setting without the brightness slider', async t => {
  const { clock, home } = await setup(t, 'tc002');
  home.start({
    clocks: [{ name: 'Kitchen', host: clock.host, brightness: false }],
    messages: [{ name: 'Door', text: 'Ding' }],
  });
  await connected(home);
  assert.deepEqual(clock.requests.filter(item => item.method !== 'GET'), []);

  await home.write('Kitchen', 'Lightbulb', 'On', false);
  await home.write('Kitchen', 'Lightbulb', 'On', true);
  await home.write('Door', 'Switch', 'On', true);
  await until(() => clock.notifications.length === 1, 'the message arrives');
  assert.deepEqual(clock.sent('PATCH', '/api/v1/settings'), []);
  assert.deepEqual([...new Set(clock.requests.filter(item => item.method !== 'GET').map(item => item.path))], ['/api/v1/display', '/api/v1/notifications']);
});

test('sensors, light level and brightness slider can be chosen, also later', async t => {
  const { clock, home } = await setup(t);
  home.start({ clocks: [{ name: 'Kitchen', host: clock.host, lightLevel: true }] });
  await connected(home);
  assert.equal(await home.read('Kitchen', 'LightSensor', 'CurrentAmbientLightLevel'), 29.3);
  home.stop();

  home.lines.length = 0;
  home.start({ clocks: [{ name: 'Kitchen', host: clock.host, sensors: false, brightness: false }] });
  await connected(home);
  for (const service of ['TemperatureSensor', 'HumiditySensor', 'LightSensor'] as const) {
    assert.throws(() => home.characteristic('Kitchen', service, 'Name'), service);
  }
  const light = home.find('Kitchen').getService('Kitchen');
  assert.equal(light?.testCharacteristic('Brightness'), false);
});

test('a state that was requested before a command does not undo the command', async t => {
  const { clock, home } = await setup(t);
  home.start({ clocks: [{ name: 'Kitchen', host: clock.host }] });
  await connected(home);
  home.stop();

  // After a restart, the first answer of the clock is held back until the command is on its way.
  let release = (): void => undefined;
  const held = new Promise<void>(resolve => {
    release = resolve;
  });
  clock.before = ({ path }) => path === '/api/v1/device' ? held : Promise.resolve();
  clock.requests.length = 0;
  home.lines.length = 0;
  home.start({ clocks: [{ name: 'Kitchen', host: clock.host }] });
  await until(() => clock.requests.length === 1, 'the state is requested');
  const command = home.write('Kitchen', 'Lightbulb', 'On', false);
  release();
  await command;
  await connected(home);
  assert.equal(clock.power, false);
  assert.equal(await home.read('Kitchen', 'Lightbulb', 'On'), false);
});

test('sends a message and turns the switch off again', async t => {
  const { clock, home } = await setup(t);
  home.start({
    clocks: [{ name: 'Kitchen', host: clock.host }],
    messages: [{ name: 'Door', text: 'Someone is at the door', color: '#FF0000', icon: 'custom', customIcon: 'bell', sound: 'chime', duration: 5 }],
  });
  await connected(home);
  await home.write('Door', 'Switch', 'On', true);
  assert.equal(home.characteristic('Door', 'Switch', 'On').value, true);
  await until(() => clock.notifications.length === 1, 'the message arrives');
  assert.deepEqual(clock.notifications[0], {
    text: 'Someone is at the door', repeat: 1, textColor: '#FF0000', icon: 'bell', sound: 'chime', durationMs: 5000,
  });
  await until(() => home.characteristic('Door', 'Switch', 'On').value === false, 'the switch turns off');
  await home.write('Door', 'Switch', 'On', false);
  assert.equal(clock.notifications.length, 1);
});

test('a dark display and quiet hours only let important messages through', async t => {
  const { clock, home } = await setup(t);
  clock.power = false;
  const config = {
    clocks: [{ name: 'Kitchen', host: clock.host }],
    messages: [{ name: 'Door', text: 'Ding' }, { name: 'Water', text: 'Water!', important: true }],
  };
  home.start({ ...config, quietHours: noQuietHours });
  await connected(home);
  await home.write('Door', 'Switch', 'On', true);
  await until(() => home.lines.some(line => line.includes('"Door" is not shown on Kitchen: the display is off')), 'dark display');
  await home.write('Water', 'Switch', 'On', true);
  await until(() => clock.notifications.length === 1, 'the important message arrives');
  assert.deepEqual(clock.notifications[0], { text: 'Water!', repeat: 1, wakeup: true, stack: false });
  home.stop();

  clock.power = true;
  home.lines.length = 0;
  home.start({ ...config, quietHours: quietNow() });
  await connected(home);
  await home.write('Door', 'Switch', 'On', true);
  await until(() => home.lines.some(line => line.includes('"Door" is not shown: quiet hours')), 'quiet hours');
  await home.write('Water', 'Switch', 'On', true);
  await until(() => clock.notifications.length === 2, 'the important message arrives');
});

test('sends a message only to the chosen clocks', async t => {
  const { clock, home } = await setup(t);
  const second = await FakeClock.start('b4cf12ab34cd', 'tc002');
  t.after(() => second.stop());
  home.start({
    clocks: [{ name: 'Kitchen', host: clock.host }, { name: 'Hall', host: second.host }],
    messages: [{ name: 'All', text: 'all' }, { name: 'One', text: 'one', clocks: 'Hall' }, { name: 'None', text: 'none', clocks: 'Attic' }],
  });
  await connected(home);
  await connected(home, 'Hall');
  for (const name of ['All', 'One', 'None']) {
    await home.write(name, 'Switch', 'On', true);
  }
  await until(() => second.notifications.length === 2 && clock.notifications.length === 1, 'the messages arrive');
  await until(() => home.lines.includes('warn: Message "None" is not shown: none of its clocks is set up.'), 'the log explains it');
  assert.deepEqual(clock.notifications.map(item => item['text']), ['all']);
});

test('a clock that is offline at the start keeps its accessory and shows No Response', async t => {
  const { clock, home } = await setup(t);
  const config = { clocks: [{ name: 'Kitchen', host: clock.host }] };
  home.start(config);
  await connected(home);
  home.stop();
  const { UUID } = home.find('Kitchen');
  const { port } = clock;
  await clock.stop();

  home.lines.length = 0;
  home.start(config);
  await until(() => home.lines.some(line => line.startsWith('warn: Kitchen')), 'the failure is reported');
  assert.match(home.lines.join('\n'), /no answer \(ECONNREFUSED\)/);
  assert.equal(home.find('Kitchen').UUID, UUID);
  await assert.rejects(home.read('Kitchen', 'Lightbulb', 'On'));
  await assert.rejects(home.read('Kitchen', 'TemperatureSensor', 'CurrentTemperature'));
  await assert.rejects(home.write('Kitchen', 'Lightbulb', 'On', true));
  await clock.listen(port);
});

test('a clock with a new IP address keeps its accessory', async t => {
  const { clock, home } = await setup(t);
  home.start({ clocks: [{ name: 'Kitchen', host: clock.host }] });
  await connected(home);
  home.stop();
  const { UUID } = home.find('Kitchen');

  const moved = await FakeClock.start(clock.uid);
  t.after(() => moved.stop());
  home.lines.length = 0;
  home.start({ clocks: [{ name: 'Living room', host: moved.host }] });
  await connected(home, 'Living room');
  assert.deepEqual(home.names(), ['Living room']);
  assert.equal(home.find('Living room').UUID, UUID);
  assert.equal(await home.read('Living room', 'Lightbulb', 'On'), true);
});

test('two clocks that swapped their addresses keep their accessories', async t => {
  const { clock, home } = await setup(t);
  const second = await FakeClock.start('b4cf12ab34cd');
  t.after(() => second.stop());
  home.start({ clocks: [{ name: 'Kitchen', host: clock.host }, { name: 'Hall', host: second.host }] });
  await connected(home);
  await connected(home, 'Hall');
  home.stop();
  const before = home.find('Kitchen').UUID;

  [clock.uid, second.uid] = [second.uid, clock.uid];
  home.lines.length = 0;
  home.start({ clocks: [{ name: 'Kitchen', host: second.host }, { name: 'Hall', host: clock.host }] });
  await connected(home);
  await connected(home, 'Hall');
  assert.deepEqual(home.names(), ['Hall', 'Kitchen']);
  assert.equal(home.find('Kitchen').UUID, before);
  await home.write('Kitchen', 'Lightbulb', 'On', false);
  assert.deepEqual([clock.power, second.power], [true, false]);
});

test('removes what is no longer in the settings, but nothing after a typing error', async t => {
  const { clock, home } = await setup(t);
  const second = await FakeClock.start('b4cf12ab34cd');
  t.after(() => second.stop());
  const kitchen = { name: 'Kitchen', host: clock.host };
  const door = { name: 'Door', text: 'Ding' };
  home.start({ clocks: [kitchen, { name: 'Hall', host: second.host }], messages: [door, { name: 'Post', text: 'Post' }] });
  await connected(home);
  await connected(home, 'Hall');
  assert.deepEqual(home.names(), ['Door', 'Hall', 'Kitchen', 'Post']);
  home.stop();

  home.lines.length = 0;
  home.start({ clocks: [kitchen, { name: 'Hall', host: '' }], messages: [door, { name: 'Post', text: '' }] });
  await connected(home);
  assert.deepEqual(home.names(), ['Door', 'Hall', 'Kitchen', 'Post']);
  home.stop();

  home.lines.length = 0;
  home.start({ clocks: [kitchen], messages: [door] });
  await connected(home);
  assert.deepEqual(home.names(), ['Door', 'Kitchen']);
});

test('the same clock twice in the settings is reported', async t => {
  const { clock, home } = await setup(t);
  home.start({ clocks: [{ name: 'Kitchen', host: clock.host }, { name: 'Copy', host: `localhost:${clock.port}` }] });
  await until(() => home.lines.some(line => line.includes('this is the same clock as another entry')), 'the copy is reported');
  assert.equal(home.names().length, 1);
});

test('explains AWTRIX 3 and a missing setup', async t => {
  const { clock, home } = await setup(t);
  clock.legacy = true;
  home.start({ clocks: [{ name: 'Kitchen', host: clock.host }] });
  await until(() => home.lines.includes('warn: Kitchen: this clock runs AWTRIX 3 (0.98). The plugin needs AWTRIX NG.'), 'AWTRIX 3 is reported');
  assert.deepEqual(home.names(), []);
  home.stop();

  home.lines.length = 0;
  home.start({});
  assert.deepEqual(home.lines, ['warn: No clock is set up. Enter the name and IP address of your clock in the plugin settings.']);
});

test('reports a lost clock once and only after the second failure', async t => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  const { clock, home } = await setup(t);
  home.start({ clocks: [{ name: 'Kitchen', host: clock.host }] });
  await connected(home);
  const { port } = clock;
  await clock.stop();
  const warnings = (): number => home.lines.filter(line => line.startsWith('warn')).length;
  const poll = async (): Promise<void> => {
    t.mock.timers.tick(30_000);
    await new Promise(resolve => setTimeout(resolve, 50));
  };

  await poll();
  assert.equal(warnings(), 0);
  assert.equal(await home.read('Kitchen', 'Lightbulb', 'On'), true);
  await poll();
  assert.equal(warnings(), 1);
  await assert.rejects(home.read('Kitchen', 'Lightbulb', 'On'));
  await poll();
  assert.equal(warnings(), 1);

  await clock.listen(port);
  clock.power = false;
  await poll();
  assert.ok(home.lines.includes('info: Kitchen: reachable again.'));
  assert.equal(await home.read('Kitchen', 'Lightbulb', 'On'), false);
});

test('shows values of other plugins on the chosen clocks', async t => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  const { clock, home } = await setup(t);
  const second = await FakeClock.start('b4cf12ab34cd', 'tc002');
  t.after(() => second.stop());
  home.home = new FakeHome();
  const door = home.home.add('0E:11', 5, 'Door', 'ContactSensor', [{ type: 'ContactSensorState', value: 0 }]);
  home.home.add('0E:11', 6, 'Bath', 'TemperatureSensor', [{ type: 'CurrentTemperature', value: 23.4, unit: 'celsius' }]);
  home.start({
    language: 'de',
    clocks: [{ name: 'Kitchen', host: clock.host }, { name: 'Hall', host: second.host }],
    values: [
      { title: 'Door', label: 'Tür', source: '0E:11/5/8/ContactSensorState' },
      { title: 'Bath', source: '0E:11/6/8/CurrentTemperature', clocks: 'Hall' },
    ],
  });
  await connected(home);
  await connected(home, 'Hall');
  home.home.discover('0E:11');
  await new Promise(resolve => setTimeout(resolve, 2_050));
  t.mock.timers.tick(5_000);
  const texts = (item: FakeClock): unknown[] => [...item.pages.values()].map(page => page['text']);
  await until(() => clock.pages.size === 1 && second.pages.size === 2, 'the pages arrive');
  assert.deepEqual(texts(clock), ['Tür zu']);
  assert.deepEqual(texts(second), ['Tür zu', '23,4°C']);

  home.home.change(door, 1);
  t.mock.timers.tick(5_000);
  await until(() => texts(clock)[0] === 'Tür offen', 'the change arrives');

  // The clock restarts and has lost its pages. They come back with the next status update.
  clock.pages.clear();
  clock.uptime = 3;
  t.mock.timers.tick(5_000);
  assert.equal(clock.pages.size, 0);
  t.mock.timers.tick(15_000);
  await until(() => clock.requests.filter(item => item.path === '/api/v1/device').length === 2, 'the status is read');
  await new Promise(resolve => setTimeout(resolve, 20));
  t.mock.timers.tick(5_000);
  await until(() => clock.pages.size === 1, 'the pages come back');
  home.stop();
  assert.equal(home.home.destroyed, true);
});

test('explains missing bridge settings', async t => {
  const { clock, home } = await setup(t);
  home.start({ clocks: [{ name: 'Kitchen', host: clock.host }], values: [{ title: 'Door', source: 'x/1/8/On' }] });
  assert.ok(home.lines.some(line => line.includes('the settings of the Homebridge bridge were not found')));
});

for (const [how, reconnect] of [
  ['by itself', async (_home: FakeHomebridge, tick: () => void) => tick()],
  ['at once after a command', async (home: FakeHomebridge) => home.write('Kitchen', 'Lightbulb', 'On', false)],
] as const) {
  test(`a clock that is plugged in later connects ${how}`, async t => {
    t.mock.timers.enable({ apis: ['setInterval'] });
    const { clock, home } = await setup(t);
    const config = { clocks: [{ name: 'Kitchen', host: clock.host }] };
    home.start(config);
    await connected(home);
    home.stop();
    const { port } = clock;
    await clock.stop();

    home.lines.length = 0;
    home.start(config);
    await until(() => home.lines.some(line => /^warn: Kitchen .*tries again every 30 seconds/.test(line)), 'the failure is reported');
    await clock.listen(port);
    await reconnect(home, () => t.mock.timers.tick(30_000));
    await connected(home);
    assert.equal(await home.read('Kitchen', 'Lightbulb', 'On'), clock.power);
  });
}

test('reports a failed command once until the clock answers again', async t => {
  const { clock, home } = await setup(t);
  home.start({ clocks: [{ name: 'Kitchen', host: clock.host }] });
  await connected(home);
  const { port } = clock;
  const failures = (): number => home.lines.filter(line => line.startsWith('warn: Kitchen: the command failed')).length;
  const fail = () => assert.rejects(home.write('Kitchen', 'Lightbulb', 'On', false));
  await clock.stop();
  await fail();
  await fail();
  assert.equal(failures(), 1);
  await clock.listen(port);
  await home.write('Kitchen', 'Lightbulb', 'On', true);
  await clock.stop();
  await fail();
  assert.equal(failures(), 2);
  await clock.listen(port);
});

test('a message that stays keeps its switch on, also after a restart of Homebridge', async t => {
  const { clock, home } = await setup(t);
  const config = { clocks: [{ name: 'Kitchen', host: clock.host }], messages: [{ name: 'Laundry', text: 'Done', stay: true }] };
  home.start(config);
  await connected(home);
  await home.write('Laundry', 'Switch', 'On', true);
  await until(() => clock.notifications.length === 1 && clock.pages.size === 1, 'the message and its page arrive');
  assert.deepEqual([...clock.pages.values()].map(page => page['text']), ['Done']);
  await new Promise(resolve => setTimeout(resolve, 1_100));
  assert.equal(await home.read('Laundry', 'Switch', 'On'), true);

  home.stop();
  home.lines.length = 0;
  home.start(config);
  await connected(home);
  assert.equal(await home.read('Laundry', 'Switch', 'On'), true);
  assert.equal(clock.notifications.length, 1);
  await home.write('Laundry', 'Switch', 'On', false);
  await until(() => clock.pages.size === 0, 'the page is removed');
  assert.equal(clock.notifications.length, 1);

  // Without "stay" in the settings, the switch is off again.
  await home.write('Laundry', 'Switch', 'On', true);
  home.stop();
  home.lines.length = 0;
  home.start({ ...config, messages: [{ name: 'Laundry', text: 'Done' }] });
  await connected(home);
  assert.equal(await home.read('Laundry', 'Switch', 'On'), false);
});

test('removes pages that were deleted from the settings, also if the clock was off in the meantime', async t => {
  t.mock.timers.enable({ apis: ['setInterval'] });
  const { clock, home } = await setup(t);
  const clocks = [{ name: 'Kitchen', host: clock.host }];
  const messages = [{ name: 'Laundry', text: 'Done', stay: true }, { name: 'Mail', text: 'Mail', stay: true }];
  home.start({ clocks, messages });
  await connected(home);
  await home.write('Laundry', 'Switch', 'On', true);
  await home.write('Mail', 'Switch', 'On', true);
  t.mock.timers.tick(5_000);
  await until(() => clock.notifications.length === 2, 'the messages arrive');
  for (let round = 0; round < 20 && clock.pages.size < 2; round += 1) {
    t.mock.timers.tick(5_000);
    await new Promise(resolve => setTimeout(resolve, 20));
  }
  assert.equal(clock.pages.size, 2);
  clock.pages.set('own-page', { text: 'Not from the plugin' });
  home.stop();

  // Homebridge restarts twice, and the clock does not answer the first time.
  const { port } = clock;
  await clock.stop();
  home.lines.length = 0;
  home.start({ clocks, messages: [] });
  await until(() => home.lines.some(line => line.startsWith('warn: Kitchen')), 'the clock is reported');
  home.stop();
  await clock.listen(port);
  home.start({ clocks, messages: [] });
  await connected(home);
  t.mock.timers.tick(5_000);
  await until(() => clock.pages.size === 1, 'the deleted pages are gone');
  assert.deepEqual([...clock.pages.keys()], ['own-page']);
  await new Promise(resolve => setTimeout(resolve, 20));
  assert.deepEqual(home.find('Kitchen').context['pages'], []);
  const { length } = clock.requests;
  t.mock.timers.tick(5_000);
  await new Promise(resolve => setTimeout(resolve, 20));
  assert.equal(clock.requests.length, length);
});

test('writes more to the log with the debug setting, but no password', async t => {
  const { clock, home } = await setup(t);
  clock.login = 'admin:top secret';
  const clocks = [{ name: 'Kitchen', host: clock.host, username: 'admin', password: 'top secret' }];
  for (const debug of [true, false]) {
    home.lines.length = 0;
    home.start({ clocks, debug, homebridgeLogin: { username: 'x', password: 'other secret' } });
    await connected(home);
    await home.write('Kitchen', 'Lightbulb', 'On', false);
    assert.ok(home.lines.includes(`${debug ? 'info: [debug]' : 'debug:'} Kitchen: display turned off.`));
    assert.doesNotMatch(home.lines.join(), /secret/);
    home.stop();
  }
});
