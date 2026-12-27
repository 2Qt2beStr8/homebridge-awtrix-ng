import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ClockClient, ClockError } from './client.js';
import { FakeClock } from './testing/fake-clock.js';

const isKind = (kind: string, message: RegExp) => (error: unknown): boolean => {
  assert.ok(error instanceof ClockError);
  assert.equal(error.kind, kind);
  assert.match(error.message, message);
  return true;
};

test('reads both clocks', async t => {
  const small = await FakeClock.start('a4cf12ab34cd', 'tc001');
  const large = await FakeClock.start('b4cf12ab34cd', 'tc002');
  t.after(() => Promise.all([small.stop(), large.stop()]));

  assert.deepEqual(await new ClockClient({ host: '127.0.0.1', port: small.port }).device(), {
    uid: 'a4cf12ab34cd', version: '1.3.0', model: 'Ulanzi TC001 / ESP32', uptime: 100, power: true, brightness: 120, temperature: 21.5, humidity: 42, lightLevel: 29.3,
  });
  assert.deepEqual(await new ClockClient({ host: '127.0.0.1', port: large.port }).device(), {
    uid: 'b4cf12ab34cd', version: '1.3.0', model: 'Ulanzi TC002', uptime: 100, power: true, brightness: 120, temperature: undefined, humidity: undefined, lightLevel: undefined,
  });
});

test('turns off auto-brightness only on a clock with a light sensor', async t => {
  const clock = await FakeClock.start();
  t.after(() => clock.stop());
  clock.autoBrightness = true;
  const client = new ClockClient({ host: '127.0.0.1', port: clock.port });
  await client.setBrightness(200, true);
  assert.equal(clock.brightness, 200);
  assert.equal(clock.autoBrightness, false);
  await client.setBrightness(100, false);
  assert.deepEqual(clock.sent('PATCH', '/api/v1/settings'), [{ autoBrightness: false, brightness: 200 }, { brightness: 100 }]);
});

test('sends the login and explains a refused one', async t => {
  const clock = await FakeClock.start();
  t.after(() => clock.stop());
  clock.login = 'admin:pässword';
  const address = { host: '127.0.0.1', port: clock.port };
  assert.equal(await new ClockClient(address, { username: 'admin', password: 'pässword' }).power(), true);
  await assert.rejects(new ClockClient(address).device(), isKind('login', /asks for a user name/));
  await assert.rejects(new ClockClient(address, { username: 'admin', password: 'x' }).device(), isKind('login', /is wrong/));
});

test('passes on the reason of the clock', async t => {
  const clock = await FakeClock.start();
  t.after(() => clock.stop());
  const client = new ClockClient({ host: '127.0.0.1', port: clock.port });
  await assert.rejects(client.setBrightness(300, false), isKind('refused', /^out of range \(brightness\)$/));
});

test('recognizes AWTRIX 3', async t => {
  const clock = await FakeClock.start();
  t.after(() => clock.stop());
  const client = new ClockClient({ host: '127.0.0.1', port: clock.port });
  assert.equal(await client.legacyVersion(), undefined);
  clock.legacy = true;
  await assert.rejects(client.device(), isKind('refused', /HTTP status 404/));
  assert.equal(await client.legacyVersion(), '0.98');
});

test('gives up on a clock that does not answer, and continues afterwards', async t => {
  const clock = await FakeClock.start();
  t.after(() => clock.stop());
  let silent = true;
  clock.before = () => silent ? new Promise(() => undefined) : Promise.resolve();
  const client = new ClockClient({ host: '127.0.0.1', port: clock.port }, undefined, 100);
  await assert.rejects(client.device(), isKind('offline', /^no answer$/));
  silent = false;
  assert.equal((await client.device()).uid, 'a4cf12ab34cd');
});

test('reports a refused connection', async () => {
  const clock = await FakeClock.start();
  const { port } = clock;
  await clock.stop();
  await assert.rejects(new ClockClient({ host: '127.0.0.1', port }).device(), isKind('offline', /ECONNREFUSED/));
});

test('sends one request at a time', async t => {
  const clock = await FakeClock.start();
  t.after(() => clock.stop());
  let running = 0;
  let most = 0;
  clock.before = async () => {
    running += 1;
    most = Math.max(most, running);
    await new Promise(resolve => setTimeout(resolve, 10));
    running -= 1;
  };
  const client = new ClockClient({ host: '127.0.0.1', port: clock.port });
  await Promise.all([client.device(), client.setPower(false), client.power(), client.notify({ text: 'a', repeat: 1 })]);
  assert.equal(most, 1);
  assert.deepEqual(clock.requests.map(item => item.method), ['GET', 'PATCH', 'GET', 'POST']);
});

test('a command does not wait long for a silent clock, and is not sent later', async t => {
  const clock = await FakeClock.start();
  t.after(() => clock.stop());
  let silent = true;
  clock.before = () => silent ? new Promise(() => undefined) : Promise.resolve();
  const client = new ClockClient({ host: '127.0.0.1', port: clock.port }, undefined, 400, 100);
  const poll = assert.rejects(client.device(), isKind('offline', /^no answer$/));
  const start = performance.now();
  // The command waits behind the request that gets no answer.
  await assert.rejects(client.setPower(false), isKind('offline', /^no answer$/));
  assert.ok(performance.now() - start < 300);
  silent = false;
  await poll;
  await client.device();
  assert.deepEqual(clock.sent('PATCH', '/api/v1/display'), []);
  await client.setPower(false);
  assert.equal(clock.power, false);
});

test('lists the sounds of a clock, with and without MP3s', async t => {
  const clock = await FakeClock.start();
  t.after(() => clock.stop());
  clock.melodies = ['testton', 'ding'];
  const client = new ClockClient({ host: '127.0.0.1', port: clock.port });
  assert.deepEqual(await client.sounds(), ['ding', 'testton']);
  clock.mp3s = ['bell.mp3'];
  assert.deepEqual(await client.sounds(), ['bell', 'ding', 'testton']);
});
