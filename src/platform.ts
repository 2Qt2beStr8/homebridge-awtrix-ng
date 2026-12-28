import type { API, DynamicPlatformPlugin, Logging, PlatformAccessory, PlatformConfig } from 'homebridge';
import { ClockClient, ClockError } from './client.js';
import type { DeviceInfo } from './client.js';
import { ClockAccessory } from './clock.js';
import { readSettings } from './config.js';
import type { Address, ClockSettings, MessageSettings, Settings } from './config.js';
import { MatterHome, readUiAccess } from './homebridge-ui.js';
import { MATTER_PREFIX } from './matter.js';
import { MessageSwitch, toNotification } from './message.js';
import { ClockPages } from './pages.js';
import { isQuiet } from './quiet-hours.js';
import { PLATFORM_NAME, PLUGIN_NAME } from './settings.js';
import { HomeValues, createClient, readBridgeAccess } from './values.js';
import type { Client, Log } from './values.js';

const POLL_MS = 30_000;
/** Changed values are collected and sent this often. A power value can change every second. */
const PAGES_MS = 5_000;
/** A clock that was connected is only reported as unreachable after that many failures in a row. */
const FAILURES_UNTIL_UNREACHABLE = 2;

interface Clock {
  settings: ClockSettings;
  client: ClockClient;
  accessory: ClockAccessory | undefined;
  pages: ClockPages;
  updatingPages: boolean;
  uptime: number;
  /** The clock has answered, so it is certain which accessory belongs to it. */
  confirmed: boolean;
  polling: boolean;
  failures: number;
  /** The problem that is already in the log. */
  reported: string | undefined;
}

function addressText(address: Address): string {
  return address.port === 80 ? address.host : `${address.host}:${address.port}`;
}

function describe(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export class AwtrixPlatform implements DynamicPlatformPlugin {
  private readonly cached = new Map<string, PlatformAccessory>();
  private readonly settings: Settings;
  private readonly clocks: Clock[] = [];
  private readonly switches: MessageSwitch[] = [];
  private timer: NodeJS.Timeout | undefined;
  private pagesTimer: NodeJS.Timeout | undefined;
  private values: HomeValues | undefined;
  private matter: MatterHome | undefined;
  private stopped = false;
  private readonly pageProblems = new Set<string>();

  private readonly log: Log;

  constructor(
    private readonly homebridgeLog: Logging,
    config: PlatformConfig,
    private readonly api: API,
  ) {
    this.settings = readSettings(config);
    this.log = {
      info: message => homebridgeLog.info(message),
      warn: message => homebridgeLog.warn(message),
      // Without the setting, the lines still appear in the debug mode of Homebridge.
      debug: message => this.settings.debug ? homebridgeLog.info(`[debug] ${message}`) : homebridgeLog.debug(message),
    };
    api.on('didFinishLaunching', () => this.start());
    api.on('shutdown', () => this.stop());
  }

  configureAccessory(accessory: PlatformAccessory): void {
    this.cached.set(accessory.UUID, accessory);
  }

  private start(): void {
    for (const problem of this.settings.problems) {
      this.log.warn(problem);
    }
    if (this.settings.clocks.length === 0) {
      this.log.warn('No clock is set up. Enter the name and IP address of your clock in the plugin settings.');
    } else {
      this.addMessages();
    }
    for (const settings of this.settings.clocks) {
      const client = new ClockClient(settings.address, settings.login);
      const isHere = (item: { clocks: string[] | undefined }): boolean => !item.clocks || item.clocks.includes(settings.name);
      const values = this.settings.values.filter(isHere);
      const staying = this.settings.messages.filter(message => message.stay && isHere(message));
      const clock: Clock = {
        settings,
        client,
        accessory: undefined,
        pages: new ClockPages(client, values, staying, this.settings.format, {
          warn: message => this.log.warn(`${settings.name}: ${message}`),
          debug: message => this.log.debug(`${settings.name}: ${message}`),
        }),
        updatingPages: false,
        uptime: 0,
        confirmed: false,
        polling: false,
        failures: 0,
        reported: undefined,
      };
      this.clocks.push(clock);
      this.attachByAddress(clock);
      void this.poll(clock);
    }
    this.removeUnusedClocks();
    if (this.clocks.length > 0) {
      this.timer = setInterval(() => this.clocks.forEach(clock => void this.poll(clock)), POLL_MS);
      this.startValues();
      this.pagesTimer = setInterval(() => this.updateAllPages(), PAGES_MS);
    }
  }

  private updateAllPages(): void {
    this.clocks.forEach(clock => void this.updatePages(clock));
  }

  private startValues(): void {
    const isMatter = (source: string): boolean => source.startsWith(MATTER_PREFIX);
    const wanted = (matter: boolean): Map<string, string> => new Map(
      this.settings.values.filter(value => isMatter(value.source) === matter).map(value => [value.source, value.title]),
    );
    this.startMatter(wanted(true));
    if (wanted(false).size === 0) {
      return;
    }
    const client = this.homeClient();
    if (!client) {
      this.log.warn('The values cannot be read: the settings of the Homebridge bridge were not found.');
      return;
    }
    const values = new HomeValues(client, wanted(false), this.log);
    this.values = values;
    values.start();
  }

  /** The names are saved with the accessory. So a page that is deleted from the settings can be removed after the restart. */
  private rememberPages(clock: Clock): void {
    const accessory = clock.accessory?.accessory;
    const { names } = clock.pages;
    if (accessory && JSON.stringify(accessory.context['pages'] ?? []) !== JSON.stringify(names)) {
      accessory.context['pages'] = names;
      this.api.updatePlatformAccessories([accessory]);
    }
  }

  private startMatter(wanted: Map<string, string>): void {
    if (wanted.size === 0) {
      return;
    }
    const access = readUiAccess(this.api.user.configPath());
    if (!access) {
      this.log.warn('The values of Matter devices cannot be read: the settings of the Homebridge UI were not found.');
      return;
    }
    this.matter = new MatterHome(access, this.settings.homebridgeLogin, wanted, this.log);
    this.matter.start();
  }

  /** The connection to the bridges of this Homebridge. */
  protected homeClient(): Client | undefined {
    const access = readBridgeAccess(this.api.user.configPath());
    return access && createClient(access, { info: () => undefined, warn: () => undefined, debug: message => this.homebridgeLog.debug(message) });
  }

  private async updatePages(clock: Clock): Promise<void> {
    if (!clock.confirmed || clock.failures > 0 || clock.updatingPages) {
      return;
    }
    clock.updatingPages = true;
    try {
      await clock.pages.update(source => this.values?.get(source) ?? this.matter?.get(source), message => this.switches.some(item => item.message === message && item.isOn));
      this.rememberPages(clock);
    } catch (error) {
      // An unexpected error must not end the pages for good. The next round tries again.
      const problem = `${clock.settings.name}: the pages could not be updated: ${describe(error)}.`;
      if (!this.pageProblems.has(problem)) {
        this.pageProblems.add(problem);
        this.log.warn(problem);
      }
    } finally {
      clock.updatingPages = false;
    }
  }

  private stop(): void {
    this.stopped = true;
    clearInterval(this.timer);
    clearInterval(this.pagesTimer);
    this.values?.stop();
    this.matter?.stop();
    this.switches.forEach(item => item.stop());
  }

  private addMessages(): void {
    const used = new Set<string>();
    for (const message of this.settings.messages) {
      const accessory = this.accessoryFor(`message:${message.name}`, message.name, this.api.hap.Categories.SWITCH, { kind: 'message' });
      used.add(accessory.UUID);
      this.switches.push(new MessageSwitch(this.api, accessory, message, item => this.sendMessage(item), () => this.updateAllPages()));
    }
    if (this.settings.messagesComplete) {
      this.remove(accessory => accessory.context['kind'] === 'message' && !used.has(accessory.UUID));
    }
  }

  private async sendMessage(message: MessageSettings): Promise<void> {
    if (!message.important && isQuiet(this.settings.quietHours, new Date())) {
      this.log.info(`Message "${message.name}" is not shown: quiet hours.`);
      return;
    }
    const targets = this.clocks.filter(({ settings }) => !message.clocks || message.clocks.includes(settings.name));
    if (targets.length === 0) {
      this.log.warn(`Message "${message.name}" is not shown: none of its clocks is set up.`);
      return;
    }
    await Promise.all(targets.map(async ({ settings, client }) => {
      try {
        // On a dark display, a message would wait and block all others until the display is turned on.
        if (!message.important && !await client.power()) {
          this.log.info(`Message "${message.name}" is not shown on ${settings.name}: the display is off.`);
          return;
        }
        await client.notify(toNotification(message));
        this.log.debug(`Message "${message.name}" was sent to ${settings.name}.`);
      } catch (error) {
        this.log.warn(`Message "${message.name}" could not be sent to ${settings.name}: ${describe(error)}.`);
      }
    }));
  }

  private async poll(clock: Clock): Promise<void> {
    if (clock.polling) {
      return;
    }
    clock.polling = true;
    try {
      const mark = clock.accessory?.mark() ?? 0;
      const info = await clock.client.device();
      if (!this.stopped) {
        this.connected(clock, info, mark);
      }
    } catch (error) {
      await this.failed(clock, error);
    } finally {
      clock.polling = false;
    }
  }

  private connected(clock: Clock, info: DeviceInfo, mark: number): void {
    const { name } = clock.settings;
    clock.failures = 0;
    const first = !clock.confirmed;
    if (!this.attachById(clock, info)) {
      this.report(clock, `${name}: this is the same clock as another entry in the settings. The entry is ignored.`);
      return;
    }
    clock.accessory?.update(info, mark);
    if (info.uptime < clock.uptime) {
      this.log.debug(`${name}: the clock has restarted. Its pages are sent again.`);
      clock.pages.reset();
    }
    clock.uptime = info.uptime;
    if (first) {
      const previous: unknown = clock.accessory?.accessory.context['pages'];
      clock.pages.setPrevious(Array.isArray(previous) ? previous.filter(item => typeof item === 'string') : []);
      this.rememberPages(clock);
      this.log.info(`${name}: connected (${info.model}, AWTRIX NG ${info.version}).`);
      this.removeUnusedClocks();
    } else if (clock.reported) {
      this.log.info(`${name}: reachable again.`);
    }
    clock.reported = undefined;
  }

  private async failed(clock: Clock, error: unknown): Promise<void> {
    const { name, address } = clock.settings;
    clock.failures += 1;
    if (clock.confirmed && clock.failures < FAILURES_UNTIL_UNREACHABLE) {
      this.log.debug(`${name}: ${describe(error)}.`);
      return;
    }
    clock.accessory?.setUnreachable();
    if (error instanceof ClockError && error.kind === 'refused') {
      const legacy = await clock.client.legacyVersion();
      if (legacy) {
        this.report(clock, `${name}: this clock runs AWTRIX 3 (${legacy}). The plugin needs AWTRIX NG.`);
        return;
      }
    }
    const next = error instanceof ClockError && error.kind === 'offline'
      ? ` The plugin tries again every ${POLL_MS / 1_000} seconds and connects by itself.`
      : '';
    this.report(clock, `${name} (${addressText(address)}): ${describe(error)}.${next}`);
  }

  /** Writes a problem to the log once, not every 30 seconds. */
  private report(clock: Clock, problem: string): void {
    if (!this.stopped && clock.reported !== problem) {
      clock.reported = problem;
      this.log.warn(problem);
    }
  }

  /** For a clock that has not answered yet: its accessory from the last time, so that the Home app shows "No Response". */
  private attachByAddress(clock: Clock): void {
    const address = addressText(clock.settings.address);
    const accessory = [...this.cached.values()].find(item => item.context['kind'] === 'clock' && item.context['address'] === address);
    if (accessory && !this.clocks.some(other => other.accessory?.accessory === accessory)) {
      clock.accessory = this.handler(clock, accessory);
    }
  }

  /** The ID of the clock decides, not its address. So rooms and automations survive a new IP address. */
  private attachById(clock: Clock, info: DeviceInfo): boolean {
    const id = `clock:${info.uid}`;
    const uuid = this.api.hap.uuid.generate(`${PLUGIN_NAME}:${id}`);
    const other = this.clocks.find(item => item !== clock && item.accessory?.accessory.UUID === uuid);
    if (other?.confirmed) {
      return false;
    }
    if (other) {
      other.accessory = undefined;
    }
    if (clock.accessory?.accessory.UUID !== uuid || !clock.confirmed) {
      const context = { kind: 'clock', address: addressText(clock.settings.address) };
      const accessory = this.accessoryFor(id, clock.settings.name, this.api.hap.Categories.LIGHTBULB, context);
      if (clock.accessory?.accessory !== accessory) {
        clock.accessory = this.handler(clock, accessory);
      }
    }
    clock.confirmed = true;
    return true;
  }

  private handler(clock: Clock, accessory: PlatformAccessory): ClockAccessory {
    return new ClockAccessory(this.api, this.log, accessory, clock.settings, clock.client, () => void this.poll(clock));
  }

  /** The accessory from the cache, or a new one. */
  private accessoryFor(id: string, name: string, category: number, context: Record<string, string>): PlatformAccessory {
    const uuid = this.api.hap.uuid.generate(`${PLUGIN_NAME}:${id}`);
    const existing = this.cached.get(uuid);
    if (existing) {
      Object.assign(existing.context, context);
      // Homebridge 1.8 does not have updateDisplayName().
      if (existing.displayName !== name && typeof existing.updateDisplayName === 'function') {
        existing.updateDisplayName(name);
      }
      this.api.updatePlatformAccessories([existing]);
      return existing;
    }
    const accessory = new this.api.platformAccessory(name, uuid, category);
    Object.assign(accessory.context, context);
    this.cached.set(uuid, accessory);
    this.api.registerPlatformAccessories(PLUGIN_NAME, PLATFORM_NAME, [accessory]);
    return accessory;
  }

  /** Only when every clock has answered it is certain that an accessory belongs to none of them. */
  private removeUnusedClocks(): void {
    if (this.settings.clocksComplete && this.clocks.every(clock => clock.confirmed)) {
      this.remove(accessory => accessory.context['kind'] === 'clock' && !this.clocks.some(clock => clock.accessory?.accessory === accessory));
    }
  }

  private remove(unused: (accessory: PlatformAccessory) => boolean): void {
    const accessories = [...this.cached.values()].filter(unused);
    if (accessories.length > 0) {
      accessories.forEach(accessory => this.cached.delete(accessory.UUID));
      this.api.unregisterPlatformAccessories(PLUGIN_NAME, PLATFORM_NAME, accessories);
      this.log.info(`Removed from HomeKit: ${accessories.map(accessory => accessory.displayName).join(', ')}.`);
    }
  }
}
