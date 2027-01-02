import { request } from 'node:http';
import type { Address } from './config.js';

/**
 * offline: no answer. login: user name or password missing or wrong.
 * refused: the device answered, but not as expected.
 */
export type ClockErrorKind = 'offline' | 'login' | 'refused';

export class ClockError extends Error {
  constructor(public readonly kind: ClockErrorKind, message: string) {
    super(message);
  }
}

/** What the plugin uses of GET /api/v1/device. Sensors that a clock does not have are undefined. */
export interface DeviceInfo {
  uid: string;
  version: string;
  model: string;
  /** Seconds since the start. A smaller number than before means that the clock has restarted. */
  uptime: number;
  power: boolean;
  /** 0 to 255, as the display shows it right now. */
  brightness: number;
  temperature: number | undefined;
  humidity: number | undefined;
  /** 0 to 100 percent. This is not lux. */
  lightLevel: number | undefined;
}

/** The part of a notification that the plugin uses. */
export interface Notification {
  text: string;
  repeat: number;
  textColor?: string;
  icon?: string;
  sound?: string;
  durationMs?: number;
  wakeup?: boolean;
  stack?: boolean;
}

/** A page that takes its turn between the apps of the clock. */
export interface Page {
  text: string;
  repeat: number;
  /** The clock removes the page by itself after this time, unless it is sent again. */
  lifetimeMs: number;
  /** How long the page stays on the display. Without it, the time of the clock for an app counts. */
  durationMs?: number;
  textColor?: string;
  icon?: string;
}

const TIMEOUT_MS = 4_000;
/** Homebridge reports a plugin as slow when a command takes 3 seconds. */
const COMMAND_LIMIT_MS = 2_500;
const MAX_ANSWER_BYTES = 262_144;

function parse(body: string): Record<string, unknown> | undefined {
  try {
    const value: unknown = JSON.parse(body);
    return typeof value === 'object' && value !== null ? value as Record<string, unknown> : undefined;
  } catch {
    return undefined;
  }
}

function finite(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

/** The text of an error answer: {"error":{"code":"...","message":"...","field":"..."}} */
function reason(status: number, answer: Record<string, unknown> | undefined): string {
  const error = answer?.['error'];
  if (typeof error === 'object' && error !== null) {
    const { message, field } = error as { message?: unknown; field?: unknown };
    if (typeof message === 'string') {
      return typeof field === 'string' ? `${message} (${field})` : message;
    }
  }
  return `HTTP status ${status}`;
}

/** Talks to one clock over its HTTP API. The requests run one after the other, because the TC001 has little memory. */
export class ClockClient {
  private last: Promise<unknown> = Promise.resolve();

  constructor(
    private readonly address: Address,
    private readonly login?: { username: string; password: string },
    private readonly timeoutMs = TIMEOUT_MS,
    private readonly commandLimitMs = COMMAND_LIMIT_MS,
  ) {}

  async device(): Promise<DeviceInfo> {
    const answer = await this.send('GET', '/api/v1/device');
    const { uid, version, boardType, matrixPower, brightness } = answer;
    if (typeof uid !== 'string' || typeof version !== 'string' || typeof matrixPower !== 'boolean') {
      throw new ClockError('refused', 'the answer does not come from AWTRIX NG');
    }
    return {
      uid,
      version,
      // The firmware for the TC001 runs on other ESP32 boards, too, and does not say which one it is.
      model: boardType === 'tc002' ? 'Ulanzi TC002' : 'Ulanzi TC001 / ESP32',
      uptime: finite(answer['uptimeSeconds']) ?? 0,
      power: matrixPower,
      brightness: finite(brightness) ?? 0,
      temperature: finite(answer['temperature']),
      humidity: finite(answer['humidity']),
      lightLevel: finite(answer['lightLevel']),
    };
  }

  /** Whether the display is on. */
  async power(): Promise<boolean> {
    return (await this.send('GET', '/api/v1/display'))['power'] !== false;
  }

  async setPower(power: boolean): Promise<void> {
    await this.command('/api/v1/display', { power });
  }

  /** While auto-brightness is on, a clock with a light sensor ignores the brightness. So it has to be turned off. */
  async setBrightness(brightness: number, hasLightSensor: boolean): Promise<void> {
    await this.command('/api/v1/settings', hasLightSensor ? { autoBrightness: false, brightness } : { brightness });
  }

  async notify(notification: Notification): Promise<void> {
    await this.send('POST', '/api/v1/notifications', notification);
  }

  async showPage(name: string, page: Page): Promise<void> {
    await this.send('PUT', `/api/v1/apps/pushed/${name}`, page);
  }

  /** The clock also says yes if there is no such page. */
  async removePage(name: string): Promise<void> {
    await this.send('DELETE', `/api/v1/apps/${name}`);
  }

  /** The names of the melodies and MP3s on the clock. Not every clock can store MP3s. */
  async sounds(): Promise<string[]> {
    const names = (items: unknown): string[] => (Array.isArray(items) ? items : [])
      .map(item => (item as { name?: unknown } | null)?.name)
      .filter(name => typeof name === 'string');
    const melodies = names((await this.send('GET', '/api/v1/audio/melodies'))['melodies']);
    let files: string[] = [];
    try {
      files = names((await this.send('GET', '/api/v1/audio/mp3'))['files']).map(name => name.replace(/\.mp3$/i, ''));
    } catch (error) {
      if (!(error instanceof ClockError) || error.kind !== 'refused') {
        throw error;
      }
    }
    return [...new Set([...melodies, ...files])].sort((a, b) => a.localeCompare(b));
  }

  /** The version of AWTRIX 3, the predecessor with another API. Undefined if it is something else. */
  async legacyVersion(): Promise<string | undefined> {
    try {
      const { version } = await this.send('GET', '/api/stats');
      return typeof version === 'string' ? version : undefined;
    } catch {
      return undefined;
    }
  }

  /**
   * A change that somebody waits for in the Home app. The limit includes the wait for earlier requests.
   * After it, the change is not sent any more, so that nothing happens that was already reported as failed.
   */
  private command(path: string, body: object): Promise<Record<string, unknown>> {
    const limit = AbortSignal.timeout(this.commandLimitMs);
    const tooLate = new Promise<never>((_resolve, reject) => {
      limit.addEventListener('abort', () => reject(new ClockError('offline', 'no answer')), { once: true });
    });
    return Promise.race([this.send('PATCH', path, body, limit), tooLate]);
  }

  private send(method: string, path: string, body?: object, limit?: AbortSignal): Promise<Record<string, unknown>> {
    const result = this.last.then(() => this.exchange(method, path, body, limit));
    this.last = result.catch(() => undefined);
    return result;
  }

  private exchange(method: string, path: string, body?: object, limit?: AbortSignal): Promise<Record<string, unknown>> {
    return new Promise((resolve, reject) => {
      if (limit?.aborted) {
        reject(new ClockError('offline', 'no answer'));
        return;
      }
      const timeout = AbortSignal.timeout(this.timeoutMs);
      const payload = body ? Buffer.from(JSON.stringify(body)) : undefined;
      const headers: Record<string, string | number> = { Accept: 'application/json' };
      if (payload) {
        headers['Content-Type'] = 'application/json';
        headers['Content-Length'] = payload.length;
      }
      if (this.login) {
        headers['Authorization'] = `Basic ${Buffer.from(`${this.login.username}:${this.login.password}`).toString('base64')}`;
      }
      const offline = (error: NodeJS.ErrnoException): void => {
        const timedOut = error.name === 'TimeoutError' || error.name === 'AbortError';
        reject(new ClockError('offline', timedOut ? 'no answer' : `no answer (${error.code ?? error.message})`));
      };
      const call = request({
        host: this.address.host,
        port: this.address.port,
        method,
        path,
        headers,
        // A new connection for every request: a clock closes idle connections without notice.
        agent: false,
        signal: limit ? AbortSignal.any([timeout, limit]) : timeout,
      }, response => {
        const chunks: Buffer[] = [];
        let size = 0;
        response.on('data', (chunk: Buffer) => {
          size += chunk.length;
          if (size > MAX_ANSWER_BYTES) {
            response.destroy(new Error('the answer is too long'));
            return;
          }
          chunks.push(chunk);
        });
        response.on('error', offline);
        response.on('end', () => {
          const status = response.statusCode ?? 0;
          const answer = parse(Buffer.concat(chunks).toString('utf8'));
          if (status === 401) {
            reject(new ClockError('login', this.login
              ? 'the user name or password is wrong'
              : 'it asks for a user name and password. Enter them in the plugin settings'));
          } else if (status < 200 || status > 299 || !answer) {
            reject(new ClockError('refused', reason(status, answer)));
          } else {
            resolve(answer);
          }
        });
      });
      call.on('error', offline);
      call.end(payload);
    });
  }
}
