import type { PlatformConfig } from 'homebridge';
import { parseTime } from './quiet-hours.js';
import type { QuietHours } from './quiet-hours.js';

/** Host and port of a clock. */
export interface Address {
  host: string;
  port: number;
}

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
  icon: string | undefined;
  sound: string | undefined;
  durationMs: number | undefined;
  /** Shown during the quiet hours and on a display that is off, too. */
  important: boolean;
  /** Names of the clocks. Undefined means all. */
  clocks: string[] | undefined;
}

export interface Settings {
  clocks: ClockSettings[];
  messages: MessageSettings[];
  quietHours: QuietHours | undefined;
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

function parseColor(value: string): string | undefined {
  const match = /^#?([0-9a-f]{6}|[0-9a-f]{3})$/i.exec(value);
  return match?.[1] ? `#${match[1].toUpperCase()}` : undefined;
}

/** The settings page saves a row that was added but not filled in, too. */
function isFilled(entry: Record<string, unknown>, keys: string[]): boolean {
  return keys.some(key => text(entry[key]) !== undefined);
}

export function readSettings(config: PlatformConfig): Settings {
  const problems: string[] = [];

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
      const username = text(entry['username']);
      clocks.push({
        name,
        address,
        login: username ? { username, password: typeof entry['password'] === 'string' ? entry['password'] : '' } : undefined,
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

    const choice = text(entry['color']) ?? 'default';
    const wanted = choice === 'custom' ? text(entry['customColor']) : choice;
    const color = wanted && wanted !== 'default' ? parseColor(wanted) : undefined;
    if (wanted && wanted !== 'default' && !color) {
      problems.push(`${label}: "${wanted}" is not a color. Example: #FF8800. The text color of the clock is used.`);
    }

    const seconds = entry['duration'];
    const validDuration = typeof seconds === 'number' && seconds >= 1 && seconds <= MAX_DURATION_SECONDS;
    if (seconds !== undefined && seconds !== null && seconds !== 0 && !validDuration) {
      problems.push(`${label}: the duration must be between 1 and ${MAX_DURATION_SECONDS} seconds. It is ignored.`);
    }

    const chosen = Array.isArray(entry['clocks']) ? entry['clocks'] : (text(entry['clocks']) ?? '').split(',');
    const names = chosen.map(item => homeName(text(item) ?? '')).filter(item => item.length > 0);
    for (const unknown of names.filter(item => !clocks.some(clock => clock.name === item))) {
      problems.push(`${label}: there is no clock called "${unknown}".`);
    }

    messages.push({
      name,
      text: content,
      color,
      icon: text(entry['icon']),
      sound: text(entry['sound']),
      durationMs: validDuration ? Math.round(seconds * 1000) : undefined,
      important: entry['important'] === true,
      clocks: names.length > 0 ? names : undefined,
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
    quietHours,
    problems,
    clocksComplete: clocks.length === clockEntries.length,
    messagesComplete: messages.length === messageEntries.length,
  };
}
