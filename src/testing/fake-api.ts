import { EventEmitter } from 'node:events';
import * as hap from '@homebridge/hap-nodejs';
import type { API, Logging, PlatformAccessory, PlatformConfig } from 'homebridge';
import { AwtrixPlatform } from '../platform.js';
import type { Client } from '../values.js';
import type { FakeHome } from './fake-home.js';

/** The part of PlatformAccessory that the plugin uses, on top of the real HomeKit classes. */
class FakeAccessory {
  context: Record<string, unknown> = {};
  private readonly hapAccessory: hap.Accessory;

  constructor(public displayName: string, public readonly UUID: string, public readonly category?: number) {
    this.hapAccessory = new hap.Accessory(displayName, UUID);
  }

  getService(type: Parameters<hap.Accessory['getService']>[0]): hap.Service | undefined {
    return this.hapAccessory.getService(type);
  }

  addService(type: typeof hap.Service.Switch, name: string): hap.Service {
    return this.hapAccessory.addService(type, name);
  }

  removeService(service: hap.Service): void {
    this.hapAccessory.removeService(service);
  }

  updateDisplayName(name: string): void {
    this.displayName = name;
  }
}

/** Homebridge as the plugin sees it. The accessories survive a restart, as in the cache of Homebridge. */
export class FakeHomebridge {
  readonly accessories = new Map<string, PlatformAccessory>();
  readonly lines: string[] = [];
  /** The devices of other plugins. */
  home: FakeHome | undefined;
  private events = new EventEmitter();

  start(config: Record<string, unknown>): void {
    this.events = new EventEmitter();
    const events = this.events;
    const api = {
      hap,
      platformAccessory: FakeAccessory,
      on: (name: string, listener: () => void) => events.on(name, listener),
      registerPlatformAccessories: (_plugin: string, _platform: string, items: PlatformAccessory[]) => {
        items.forEach(item => this.accessories.set(item.UUID, item));
      },
      unregisterPlatformAccessories: (_plugin: string, _platform: string, items: PlatformAccessory[]) => {
        items.forEach(item => this.accessories.delete(item.UUID));
      },
      updatePlatformAccessories: () => undefined,
    } as unknown as API;
    const write = (level: string) => (text: string): void => {
      this.lines.push(`${level}: ${text}`);
    };
    const log = { info: write('info'), warn: write('warn'), error: write('error'), debug: write('debug') } as unknown as Logging;
    const { home } = this;
    class TestPlatform extends AwtrixPlatform {
      protected override homeClient(): Client | undefined {
        return home?.client;
      }
    }
    const platform = new TestPlatform(log, { platform: 'AwtrixNG', ...config } as PlatformConfig, api);
    this.accessories.forEach(accessory => platform.configureAccessory(accessory));
    events.emit('didFinishLaunching');
  }

  stop(): void {
    this.events.emit('shutdown');
  }

  names(): string[] {
    return [...this.accessories.values()].map(accessory => accessory.displayName).sort();
  }

  find(name: string): PlatformAccessory {
    const accessory = [...this.accessories.values()].find(item => item.displayName === name);
    if (!accessory) {
      throw new Error(`There is no accessory called ${name}.`);
    }
    return accessory;
  }

  characteristic(name: string, service: keyof typeof hap.Service, characteristic: keyof typeof hap.Characteristic): hap.Characteristic {
    const found = this.find(name).getService(hap.Service[service] as never) as unknown as hap.Service | undefined;
    if (!found) {
      throw new Error(`${name} has no service ${service}.`);
    }
    return found.getCharacteristic(hap.Characteristic[characteristic] as never) as hap.Characteristic;
  }

  /** Reads as the Home app does. */
  async read(name: string, service: keyof typeof hap.Service, characteristic: keyof typeof hap.Characteristic): Promise<unknown> {
    return this.characteristic(name, service, characteristic).handleGetRequest();
  }

  /** Writes as the Home app does. */
  async write(name: string, service: keyof typeof hap.Service, characteristic: keyof typeof hap.Characteristic, value: boolean | number): Promise<void> {
    await this.characteristic(name, service, characteristic).handleSetRequest(value);
  }
}

/** Waits until the condition is true. */
export async function until(condition: () => boolean, what: string): Promise<void> {
  const end = Date.now() + 5_000;
  while (!condition()) {
    if (Date.now() > end) {
      throw new Error(`Timeout: ${what}`);
    }
    await new Promise(resolve => setTimeout(resolve, 5));
  }
}
