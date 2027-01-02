import { createHash } from 'node:crypto';
import type { PlatformConfig } from 'homebridge';
import type { Condition } from './condition.js';
import type { FormatOptions } from './format.js';
import { isIconName } from './icons.js';
import type { IconName } from './icons.js';
import { parseTime } from './quiet-hours.js';
import type { QuietHours } from './quiet-hours.js';

/** Host and port of a clock. */
export interface Address {
  host: string;
  port: number;
}

/** auto: the plugin chooses. builtin: an icon of the plugin. stored: an icon on the clock. */
export type IconChoice = { kind: 'auto' } | { kind: 'builtin'; name: IconName } | { kind: 'stored'; name: string } | undefined;

export interface ClockSettings {
  name: string;
  address: Address;
  login: { username: string; password: string } | undefined;
  /** Whether the Home app can change the brightness. */
  brightness: boolean;
  /** Show temperature and humidity if the clock measures them. */
  sensors: boolean;
  /** Show the light level if the clock measures it. */
  lightLevel: boolean;
}

export interface MessageSettings {
  name: string;
  text: string;
  color: string | undefined;
  icon: IconChoice;
  sound: string | undefined;
  durationMs: number | undefined;
  /** Shown during the quiet hours and on a display that is off, too. */
  important: boolean;
  /** The message stays as a page on the clock until its switch is turned off. */
  stay: boolean;
  /** Name of that page on the clock. */
  page: string;
  /** Names of the clocks. Undefined means all. */
  clocks: string[] | undefined;
}

/** A HomeKit value that is shown as a page on the clock. */
export interface ValueSettings {
  /** Name of the page on the clock. */
  page: string;
  /** Name for the log. */
  title: string;
  /** Which value it is, see values.ts. */
  source: string;
  /** Text in front of the value. Undefined shows only the value. */
  label: string | undefined;
  /** Shown instead of the name and the value. */
  ownText: string | undefined;
  /** How long the page stays on the display. Undefined uses the time of the clock. */
  durationMs: number | undefined;
  color: string | undefined;
  icon: IconChoice;
  clocks: string[] | undefined;
  /** Undefined means always. */
  condition: Condition | undefined;
}

export interface Settings {
  clocks: ClockSettings[];
  messages: MessageSettings[];
  values: ValueSettings[];
  format: FormatOptions;
  quietHours: QuietHours | undefined;
  /** The Homebridge user for the values of Matter devices. */
  homebridgeLogin: { username: string; password: string } | undefined;
  /** Write more to the log. */
  debug: boolean;
  /** What is wrong in the settings, for the log. */
  problems: string[];
  /** False if an entry was left out. Then no accessory of this kind may be removed: a typing error must not cost rooms and automations. */
  clocksComplete: boolean;
  messagesComplete: boolean;
}

const MAX_NAME_LENGTH = 64;
const MAX_DURATION_SECONDS = 3600;

function record(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function list(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

/** Trimmed text. Undefined if there is none. */
function text(value: unknown): string | undefined {
  if (typeof value !== 'string' && typeof value !== 'number') {
    return undefined;
  }
  return String(value).trim() || undefined;
}

/** A name that HomeKit accepts: letters, numbers, spaces and simple punctuation, with a letter or number at both ends. */
export function homeName(name: string): string {
  return name
    .replace(/[^\p{L}\p{N}\p{Zs}’'&!._:;()/,-]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .slice(0, MAX_NAME_LENGTH)
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
}

/** Reads "192.168.1.20", "192.168.1.20:8080", "awtrix.local" or a copied "http://192.168.1.20/". */
export function parseAddress(input: string): Address | undefined {
  const plain = input.trim().replace(/^http:\/\//i, '');
  if (!plain || plain.includes('://') || /[\s@]/.test(plain)) {
    return undefined;
  }
  try {
    const url = new URL(`http://${plain}`);
    return { host: url.hostname.replace(/^\[|\]$/g, ''), port: Number(url.port || 80) };
  } catch {
    return undefined;
  }
}

/** The clock allows 32 characters for the name of a page: letters, digits, _ and -. */
function pageName(title: string, source: string): string {
  const readable = title
    .toLowerCase()
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .normalize('NFD')
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 20)
    .replace(/^-+|-+$/g, '');
  const id = createHash('sha256').update(source).digest('hex').slice(0, 6);
  return ['hb', readable, id].filter(part => part.length > 0).join('-');
}

function readIcon(entry: Record<string, unknown>): IconChoice {
  const choice = text(entry['icon']);
  if (choice === 'auto') {
    return { kind: 'auto' };
  }
  const name = choice === 'custom' ? text(entry['customIcon']) : choice;
  if (!name || name === 'none') {
    return undefined;
  }
  // "Own icon" always means the icon on the clock, even if the plugin has one with the same name.
  return choice !== 'custom' && isIconName(name) ? { kind: 'builtin', name } : { kind: 'stored', name };
}

function parseColor(value: string): string | undefined {
  const match = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/i.exec(value);
  return match?.[1] ? `#${match[1].toUpperCase()}` : undefined;
}

/** The settings page saves a row that was added but not filled in, too. */
function isFilled(entry: Record<string, unknown>, keys: string[]): boolean {
  return keys.some(key => text(entry[key]) !== undefined);
}

/** User name and password. Undefined without a user name. */
export function readLogin(value: unknown): { username: string; password: string } | undefined {
  const entry = record(value);
  const username = text(entry['username']);
  return username ? { username, password: typeof entry['password'] === 'string' ? entry['password'] : '' } : undefined;
}

export function readSettings(config: PlatformConfig): Settings {
  const problems: string[] = [];

  const readColor = (entry: Record<string, unknown>, label: string): string | undefined => {
    const choice = text(entry['color']) ?? 'default';
    const wanted = choice === 'custom' ? text(entry['customColor']) : choice;
    if (!wanted || wanted === 'default') {
      return undefined;
    }
    const color = parseColor(wanted);
    if (!color) {
      problems.push(`${label}: "${wanted}" is not a color. Example: #FF8800. The text color of the clock is used.`);
    }
    return color;
  };
  const readDuration = (entry: Record<string, unknown>, label: string): number | undefined => {
    const seconds = entry['duration'];
    const valid = typeof seconds === 'number' && seconds >= 1 && seconds <= MAX_DURATION_SECONDS;
    if (seconds !== undefined && seconds !== null && seconds !== 0 && !valid) {
      problems.push(`${label}: the duration must be between 1 and ${MAX_DURATION_SECONDS} seconds. It is ignored.`);
    }
    return valid ? Math.round(seconds * 1000) : undefined;
  };
  const readClocks = (entry: Record<string, unknown>, label: string): string[] | undefined => {
    const chosen = Array.isArray(entry['clocks']) ? entry['clocks'] : (text(entry['clocks']) ?? '').split(',');
    const names = chosen.map(item => homeName(text(item) ?? '')).filter(item => item.length > 0);
    for (const unknown of names.filter(item => !clocks.some(clock => clock.name === item))) {
      problems.push(`${label}: there is no clock called "${unknown}".`);
    }
    return names.length > 0 ? names : undefined;
  };

  const readCondition = (entry: Record<string, unknown>, label: string): Condition | undefined => {
    const kind = text(entry['showWhen']);
    if (kind === 'active' || kind === 'inactive') {
      return { kind };
    }
    if (kind !== 'above' && kind !== 'below') {
      return undefined;
    }
    const limit = Number(text(entry['limit'])?.replace(',', '.') ?? NaN);
    if (!Number.isFinite(limit)) {
      problems.push(`${label}: the limit is missing. The value is always shown.`);
      return undefined;
    }
    return { kind, limit };
  };

  const clocks: ClockSettings[] = [];
  const clockEntries = list(config['clocks']).map(record).filter(entry => isFilled(entry, ['name', 'host']));
  for (const [index, entry] of clockEntries.entries()) {
    const name = homeName(text(entry['name']) ?? '');
    const label = name ? `Clock "${name}"` : `Clock ${index + 1}`;
    const host = text(entry['host']);
    const address = host ? parseAddress(host) : undefined;
    if (!name) {
      problems.push(`${label}: the name is missing. It needs at least one letter or number.`);
    } else if (clocks.some(clock => clock.name === name)) {
      problems.push(`${label}: there is already a clock with this name.`);
    } else if (!address) {
      problems.push(`${label}: ${host ? `"${host}" is not a valid address` : 'the IP address is missing'}. Example: 192.168.1.20`);
    } else {
      clocks.push({
        name,
        address,
        login: readLogin(entry),
        brightness: entry['brightness'] !== false,
        sensors: entry['sensors'] !== false,
        lightLevel: entry['lightLevel'] === true,
      });
    }
  }

  const messages: MessageSettings[] = [];
  const messageEntries = list(config['messages']).map(record).filter(entry => isFilled(entry, ['name', 'text']));
  for (const [index, entry] of messageEntries.entries()) {
    const name = homeName(text(entry['name']) ?? '');
    const label = name ? `Message "${name}"` : `Message ${index + 1}`;
    const content = text(entry['text']);
    if (!name) {
      problems.push(`${label}: the name is missing. It needs at least one letter or number.`);
      continue;
    }
    if (messages.some(message => message.name === name)) {
      problems.push(`${label}: there is already a message with this name.`);
      continue;
    }
    if (!content) {
      problems.push(`${label}: the text is missing.`);
      continue;
    }

    const color = readColor(entry, label);
    messages.push({
      name,
      text: content,
      color,
      icon: readIcon(entry),
      sound: text(entry['sound']),
      durationMs: readDuration(entry, label),
      important: entry['important'] === true,
      stay: entry['stay'] === true,
      page: pageName(name, `message:${name}`),
      clocks: readClocks(entry, label),
    });
  }

  const values: ValueSettings[] = [];
  for (const entry of list(config['values']).map(record).filter(item => isFilled(item, ['title', 'source', 'label']))) {
    const source = text(entry['source']);
    const title = text(entry['title']) ?? text(entry['label']) ?? 'Value';
    const label = `Value "${title}"`;
    if (!source) {
      problems.push(`${label}: choose it from the list at the top of the plugin settings.`);
      continue;
    }
    const page = pageName(title, source);
    if (values.some(value => value.page === page)) {
      problems.push(`${label}: this value is already in the settings.`);
      continue;
    }
    values.push({
      page,
      title,
      source,
      label: entry['showLabel'] === false ? undefined : text(entry['label']),
      ownText: text(entry['ownText']),
      durationMs: readDuration(entry, label),
      color: readColor(entry, label),
      icon: entry['icon'] === undefined ? { kind: 'auto' } : readIcon(entry),
      clocks: readClocks(entry, label),
      condition: readCondition(entry, label),
    });
  }

  const quiet = record(config['quietHours']);
  const from = text(quiet['start']);
  const until = text(quiet['end']);
  let quietHours: QuietHours | undefined;
  if (from !== undefined || until !== undefined) {
    const start = parseTime(from ?? '');
    const end = parseTime(until ?? '');
    if (start === undefined || end === undefined || start === end) {
      problems.push('Quiet hours: enter two different times, for example 22:00 and 07:00. The quiet hours are off.');
    } else {
      quietHours = { start, end };
    }
  }

  return {
    clocks,
    messages,
    values,
    format: { language: config['language'] === 'de' ? 'de' : 'en', fahrenheit: config['temperatureUnit'] === 'fahrenheit' },
    quietHours,
    homebridgeLogin: readLogin(config['homebridgeLogin']),
    debug: config['debug'] === true,
    problems,
    clocksComplete: clocks.length === clockEntries.length,
    messagesComplete: messages.length === messageEntries.length,
  };
}
