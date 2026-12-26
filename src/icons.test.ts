import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ICON_NAMES, iconFor, iconImage, isIconName } from './icons.js';

/** Reads a GIF as the clock does: palette, code size, and the LZW codes with a growing table. */
function decode(image: string): { width: number; height: number; pixels: string[] } {
  const bytes = Buffer.from(image.replace('data:image/gif;base64,', ''), 'base64');
  assert.equal(bytes.toString('latin1', 0, 6), 'GIF89a');
  const width = bytes.readUInt16LE(6);
  const height = bytes.readUInt16LE(8);
  const colors = 2 << (bytes.readUInt8(10) & 7);
  let at = 13 + colors * 3;
  assert.equal(bytes[at], 0x2C);
  const minimum = bytes.readUInt8(at + 10);
  at += 11;
  const blocks: Buffer[] = [];
  for (let size = bytes.readUInt8(at); size > 0; size = bytes.readUInt8(at)) {
    blocks.push(bytes.subarray(at + 1, at + 1 + size));
    at += size + 1;
  }
  assert.equal(bytes[at + 1], 0x3B);
  assert.equal(bytes.length, at + 2);
  const data = Buffer.concat(blocks);
  const clear = 1 << minimum;
  let table: number[][] = [];
  let bits = minimum + 1;
  let previous: number[] | undefined;
  let position = 0;
  const pixels: string[] = [];
  for (;;) {
    let code = 0;
    for (let bit = 0; bit < bits; bit += 1, position += 1) {
      code |= (((data[position >> 3] ?? 0) >> (position & 7)) & 1) << bit;
    }
    if (code === clear) {
      table = Array.from({ length: clear + 2 }, (_, index) => [index]);
      bits = minimum + 1;
      previous = undefined;
      continue;
    }
    if (code === clear + 1) {
      return { width, height, pixels };
    }
    const entry = table[code] ?? [...previous ?? [], previous?.[0] ?? 0];
    if (previous) {
      table.push([...previous, entry[0] ?? 0]);
      if (table.length === 1 << bits && bits < 12) {
        bits += 1;
      }
    }
    pixels.push(...entry.map(color => bytes.toString('hex', 13 + color * 3, 16 + color * 3)));
    previous = entry;
  }
}

test('every icon is a valid GIF of 8 x 8 pixels', () => {
  assert.ok(ICON_NAMES.length > 30);
  for (const name of ICON_NAMES) {
    const { width, height, pixels } = decode(iconImage(name));
    assert.deepEqual([width, height, pixels.length], [8, 8, 64], name);
    assert.ok(new Set(pixels).size > 1, name);
    // The TC001 accepts at most 8192 bytes per request.
    assert.ok(iconImage(name).length < 300, name);
  }
  const { pixels } = decode(iconImage('mail'));
  assert.deepEqual(pixels.slice(0, 8), Array(8).fill('000000'));
  assert.deepEqual(pixels.slice(8, 16), Array(8).fill('ffffff'));
});

test('no two icons look the same', () => {
  assert.equal(new Set(ICON_NAMES.map(iconImage)).size, ICON_NAMES.length);
});

test('chooses an icon that fits the value', () => {
  const icon = (type: string, value: number | boolean, service = ''): string => iconFor({ type, value, service });
  assert.equal(icon('CurrentTemperature', 21), 'thermometer');
  assert.equal(icon('CurrentRelativeHumidity', 40), 'drop');
  assert.equal(icon('ContactSensorState', 0), 'door-closed');
  assert.equal(icon('ContactSensorState', 1), 'door-open');
  assert.equal(icon('CurrentDoorState', 0), 'door-open');
  assert.equal(icon('CurrentDoorState', 1), 'door-closed');
  assert.equal(icon('LockCurrentState', 1), 'lock-closed');
  assert.equal(icon('On', true, 'Lightbulb'), 'light-on');
  assert.equal(icon('On', false, 'Lightbulb'), 'light-off');
  assert.equal(icon('On', true, 'Outlet'), 'power');
  assert.equal(icon('Active', 1, 'Valve'), 'drop');
  assert.equal(icon('BatteryLevel', 90), 'battery-full');
  assert.equal(icon('BatteryLevel', 50), 'battery-half');
  assert.equal(icon('BatteryLevel', 20), 'battery-low');
  assert.equal(icon('CurrentHeatingCoolingState', 1), 'flame');
  assert.equal(icon('CurrentHeaterCoolerState', 9), 'thermometer');
  assert.equal(icon('CurrentConsumption', 12), 'energy');
  assert.equal(icon('CarbonDioxideLevel', 800), 'air');
  assert.equal(icon('SomethingNew', 1), 'home');
  assert.ok(isIconName('bell') && !isIconName('toString') && !isIconName('1234'));
});
