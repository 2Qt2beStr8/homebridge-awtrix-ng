import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isActive } from './condition.js';
import { valueText } from './format.js';
import { iconFor } from './icons.js';
import { isMatterService, matterValues } from './matter.js';
import type { MatterService } from './matter.js';
import { matterDevice } from './testing/fake-ui.js';

const show = (deviceType: string, clusters: Record<string, object>) => {
  const device = matterDevice('a', 'Device', deviceType, clusters);
  assert.ok(isMatterService(device));
  return matterValues(device).map(({ value, reading }) => [value, valueText(reading, { language: 'en', fahrenheit: false }), iconFor(reading)]);
};

test('shows the values of an outlet with a power meter', () => {
  assert.deepEqual(show('OnOffPlugInUnit', {
    onOff: { onOff: true, globalSceneControl: true },
    electricalPowerMeasurement: { activePower: 45_670, voltage: 231_400, activeCurrent: 212, frequency: null },
    electricalEnergyMeasurement: { cumulativeEnergyImported: { energy: '1234567' } },
  }), [
    ['On', 'on', 'power'], ['Power', '45.7 W', 'energy'], ['Voltage', '231 V', 'energy'], ['Current', '0.21 A', 'energy'], ['Energy', '1.23 kWh', 'energy'],
  ]);
});

test('translates sensors and other devices', () => {
  assert.deepEqual(show('DimmableLight', { onOff: { onOff: false }, levelControl: { currentLevel: 127 } }), [['On', 'off', 'light-off'], ['Brightness', '50%', 'light-on']]);
  assert.deepEqual(show('OnOffPlugInUnit', { levelControl: { currentLevel: 127 } }), []);
  assert.deepEqual(show('TemperatureSensor', { temperatureMeasurement: { measuredValue: 2150 }, relativeHumidityMeasurement: { measuredValue: 4200 } }), [
    ['Temperature', '21.5°C', 'thermometer'], ['Humidity', '42%', 'drop'],
  ]);
  assert.deepEqual(show('LightSensor', { illuminanceMeasurement: { measuredValue: 20_001 } }), [['Light level', '100 lx', 'sun']]);
  assert.deepEqual(show('ContactSensor', { booleanState: { stateValue: true }, powerSource: { batPercentRemaining: 30, batChargeLevel: 1 } }), [
    ['Contact', 'closed', 'door-closed'], ['Battery', '15%', 'battery-low'], ['Battery low', 'low', 'battery-low'],
  ]);
  assert.deepEqual(show('WaterLeakDetector', { booleanState: { stateValue: true } }), [['Leak', 'water', 'warning']]);
  assert.deepEqual(show('MotionSensor', { occupancySensing: { occupancy: { occupied: true } } }), [['Occupancy', 'occupied', 'person']]);
  assert.deepEqual(show('DoorLock', { doorLock: { lockState: 1 } }), [['Lock', 'locked', 'lock-closed']]);
  assert.deepEqual(show('WindowCovering', { windowCovering: { currentPositionLiftPercent100ths: 2500 } }), [['Position', '75%', 'blind']]);
  assert.deepEqual(show('Thermostat', { thermostat: { localTemperature: 2010, occupiedHeatingSetpoint: 2200, systemMode: 4 } }), [
    ['Temperature', '20.1°C', 'thermometer'], ['Heating target', '22°C', 'thermometer'], ['Mode', 'heating', 'flame'],
  ]);
  assert.deepEqual(show('AirQualitySensor', { carbonDioxideConcentrationMeasurement: { measuredValue: 812, measurementUnit: 0 } }), [['Carbon dioxide', '812 ppm', 'air']]);
});

test('knows no value where Matter knows none', () => {
  const device = matterDevice('a', 'D', 'ContactSensor', {
    temperatureMeasurement: { measuredValue: null }, booleanState: { stateValue: null }, electricalEnergyMeasurement: { cumulativeEnergyImported: null },
  }) as MatterService;
  const values = matterValues(device);
  assert.equal(values.length, 3);
  assert.deepEqual(values.map(({ reading }) => [reading.value, isActive(reading)]), [[undefined, undefined], [undefined, undefined], [undefined, undefined]]);
  assert.equal(isMatterService({ protocol: 'hap', uniqueId: 'x' }), false);
  assert.equal(isMatterService(null), false);
});

test('a part of a device has its own source', () => {
  const [value] = matterValues(matterDevice('uuid:left', 'Strip - Left', 'OnOffPlugInUnit', { onOff: { onOff: true } }) as MatterService);
  assert.equal(value?.source, 'matter:uuid:left/onOff/onOff');
});
