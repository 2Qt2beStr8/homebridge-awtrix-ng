import assert from 'node:assert/strict';
import { test } from 'node:test';
import { searchClocks } from './discovery.js';
import { FakeClock } from './testing/fake-clock.js';

test('finds clocks, also one with a login, and leaves out what does not answer', async t => {
  const open = await FakeClock.start('a1', 'tc001');
  const locked = await FakeClock.start('b2', 'tc002');
  locked.login = 'admin:x';
  t.after(async () => {
    await open.stop();
    await locked.stop();
  });
  let stopped = false;
  const clocks = await searchClocks(found => {
    const addresses = ['fe80::1', '127.0.0.1'];
    found({ name: 'awtrixng-a1', port: open.port, addresses, txt: { name: 'Kitchen-Clock', id: 'a1' } });
    // The same clock again, as on a second network interface.
    found({ name: 'awtrixng-a1', port: open.port, addresses, txt: { name: 'Kitchen-Clock', id: 'a1' } });
    found({ name: 'awtrixng-b2', port: locked.port, referer: { address: '127.0.0.1' } });
    found({ name: 'gone', port: 9, addresses: ['127.0.0.1'] });
    found({ name: 'no-ipv4', port: 80, addresses: ['fe80::2'] });
    return () => {
      stopped = true;
    };
  }, 20);
  assert.equal(stopped, true);
  assert.deepEqual(clocks, [
    { hostname: 'awtrixng-b2', host: locked.host, model: 'AWTRIX NG', needsLogin: true },
    { hostname: 'Kitchen-Clock', host: open.host, model: 'Ulanzi TC001 / ESP32', needsLogin: false },
  ]);
});
