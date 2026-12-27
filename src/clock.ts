import type { API, CharacteristicValue, PlatformAccessory, Service } from 'homebridge';
import type { ClockClient, DeviceInfo } from './client.js';
import type { ClockSettings } from './config.js';
import type { Log } from './values.js';

const MAX_BRIGHTNESS = 255;
/** HomeKit does not allow a light level of 0. */
const MIN_LIGHT_LEVEL = 0.0001;

/** 0 to 255 of the clock as 1 to 100 percent. 0 percent would mean "off" in the Home app. */
export function toPercent(brightness: number): number {
  return Math.min(100, Math.max(1, Math.round(brightness / MAX_BRIGHTNESS * 100)));
}

export function fromPercent(percent: number): number {
  return Math.round(percent / 100 * MAX_BRIGHTNESS);
}

/** One clock in the Home app: the display as a light and the sensors that the clock has. */
export class ClockAccessory {
  private readonly light: Service;
  private power = false;
  private percent = 100;
  private hasLightSensor = false;
  private reachable = false;
  /** A failed command is in the log once, until the clock answers again. */
  private failureReported = false;
  /** Changes with every start and end of a command. A state that was requested before is outdated. */
  private commands = 0;

  constructor(
    private readonly api: API,
    private readonly log: Log,
    public readonly accessory: PlatformAccessory,
    private readonly settings: ClockSettings,
    private readonly client: ClockClient,
    /** Is called when a clock that was unreachable has carried out a command. */
    private readonly onAnswer: () => void,
  ) {
    const { Service, Characteristic } = api.hap;
    this.light = accessory.getService(Service.Lightbulb) ?? accessory.addService(Service.Lightbulb, settings.name);
    this.light.setCharacteristic(Characteristic.Name, settings.name);
    this.light.getCharacteristic(Characteristic.On)
      .onGet(() => this.read(() => this.power))
      .onSet(value => this.command(() => this.setPower(value === true || value === 1)));
    if (settings.brightness) {
      this.light.getCharacteristic(Characteristic.Brightness)
        .onGet(() => this.read(() => this.percent))
        .onSet(value => this.command(() => this.setBrightness(value)));
    } else if (this.light.testCharacteristic(Characteristic.Brightness)) {
      this.light.removeCharacteristic(this.light.getCharacteristic(Characteristic.Brightness));
    }
    for (const [type, wanted] of [
      [Service.TemperatureSensor, settings.sensors],
      [Service.HumiditySensor, settings.sensors],
      [Service.LightSensor, settings.lightLevel],
    ] as const) {
      const service = accessory.getService(type);
      if (service && wanted) {
        this.guard(service);
      } else if (service) {
        accessory.removeService(service);
      }
    }
  }

  /** Call this before the state is requested, and hand the result to update(). */
  mark(): number {
    return this.commands;
  }

  /** Takes over the state of the clock. The display state is left out if a command was sent after mark(). */
  update(info: DeviceInfo, mark: number): void {
    const { Service, Characteristic } = this.api.hap;
    this.reachable = true;
    this.failureReported = false;
    this.hasLightSensor = info.lightLevel !== undefined;
    this.accessory.getService(Service.AccessoryInformation)
      ?.setCharacteristic(Characteristic.Manufacturer, 'AWTRIX NG')
      .setCharacteristic(Characteristic.Model, info.model)
      .setCharacteristic(Characteristic.SerialNumber, info.uid)
      .setCharacteristic(Characteristic.FirmwareRevision, info.version);

    if (mark === this.commands) {
      this.power = info.power;
      this.light.updateCharacteristic(Characteristic.On, this.power);
      // The brightness of a dark display says nothing about the brightness after turning it on.
      if (info.power) {
        this.percent = toPercent(info.brightness);
      }
      if (this.settings.brightness) {
        this.light.updateCharacteristic(Characteristic.Brightness, this.percent);
      }
    }

    if (this.settings.sensors && info.temperature !== undefined) {
      this.sensor(Service.TemperatureSensor, 'Temperature').getCharacteristic(Characteristic.CurrentTemperature)
        .setProps({ minValue: -40, maxValue: 100 })
        .updateValue(info.temperature);
    }
    if (this.settings.sensors && info.humidity !== undefined) {
      this.sensor(Service.HumiditySensor, 'Humidity')
        .updateCharacteristic(Characteristic.CurrentRelativeHumidity, Math.min(100, Math.max(0, info.humidity)));
    }
    if (this.settings.lightLevel && info.lightLevel !== undefined) {
      this.sensor(Service.LightSensor, 'Light level')
        .updateCharacteristic(Characteristic.CurrentAmbientLightLevel, Math.max(MIN_LIGHT_LEVEL, info.lightLevel));
    }
  }

  /** From now on the Home app shows "No Response" until update() is called. */
  setUnreachable(): void {
    this.reachable = false;
  }

  private sensor(type: typeof Service.TemperatureSensor, label: string): Service {
    const { Characteristic } = this.api.hap;
    const existing = this.accessory.getService(type);
    if (existing) {
      return existing;
    }
    const added = this.accessory.addService(type, `${this.settings.name} ${label}`);
    this.guard(added);
    added.setCharacteristic(Characteristic.Name, `${this.settings.name} ${label}`);
    this.api.updatePlatformAccessories([this.accessory]);
    return added;
  }

  /** While the clock does not answer, an old value of a sensor is not shown as current. */
  private guard(service: Service): void {
    const { Characteristic } = this.api.hap;
    for (const type of [
      Characteristic.CurrentTemperature,
      Characteristic.CurrentRelativeHumidity,
      Characteristic.CurrentAmbientLightLevel,
    ]) {
      if (service.testCharacteristic(type)) {
        const characteristic = service.getCharacteristic(type);
        characteristic.onGet(() => this.read(() => characteristic.value));
      }
    }
  }

  private read<T>(value: () => T): T {
    if (!this.reachable) {
      throw this.noResponse();
    }
    return value();
  }

  private noResponse(): Error {
    const { HapStatusError, HAPStatus } = this.api.hap;
    return new HapStatusError(HAPStatus.SERVICE_COMMUNICATION_FAILURE);
  }

  private async setPower(power: boolean): Promise<void> {
    await this.client.setPower(power);
    this.log.debug(`${this.settings.name}: display turned ${power ? 'on' : 'off'}.`);
    this.power = power;
  }

  private async setBrightness(value: CharacteristicValue): Promise<void> {
    const percent = Number(value);
    if (percent <= 0) {
      await this.setPower(false);
      return;
    }
    await this.client.setBrightness(fromPercent(percent), this.hasLightSensor);
    this.percent = percent;
    this.log.debug(`${this.settings.name}: brightness set to ${percent}%.`);
  }

  private async command(run: () => Promise<void>): Promise<void> {
    this.commands += 1;
    try {
      await run();
      this.failureReported = false;
      if (!this.reachable) {
        this.onAnswer();
      }
    } catch (error) {
      const text = `${this.settings.name}: the command failed: ${error instanceof Error ? error.message : String(error)}.`;
      if (this.failureReported) {
        this.log.debug(text);
      } else {
        this.failureReported = true;
        this.log.warn(text);
      }
      throw this.noResponse();
    } finally {
      this.commands += 1;
    }
  }
}
