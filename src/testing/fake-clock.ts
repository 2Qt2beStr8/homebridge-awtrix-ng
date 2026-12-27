import { createServer } from 'node:http';
import type { IncomingMessage, Server, ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';

const NOTIFICATION_KEYS = new Set(['text', 'repeat', 'textColor', 'icon', 'sound', 'durationMs', 'wakeup', 'stack']);

const PAGE_KEYS = new Set(['text', 'repeat', 'textColor', 'icon', 'lifetimeMs']);

export interface FakeRequest {
  method: string;
  path: string;
  body: unknown;
}

/** A clock with the part of the AWTRIX NG HTTP API that the plugin uses, as described in the documentation of AWTRIX NG 1.3.0. */
export class FakeClock {
  readonly requests: FakeRequest[] = [];
  readonly notifications: Record<string, unknown>[] = [];
  readonly pages = new Map<string, Record<string, unknown>>();
  power = true;
  brightness = 120;
  uptime = 100;
  autoBrightness = false;
  /** Answers like AWTRIX 3 instead of AWTRIX NG. */
  legacy = false;
  melodies: string[] = [];
  /** Undefined: this clock cannot store MP3s. */
  mp3s: string[] | undefined;
  login: string | undefined;
  /** Runs before every answer. A test can use it to delay the answer. */
  before: (request: FakeRequest) => Promise<void> = async () => undefined;
  private readonly server: Server;

  private constructor(public uid: string, public board: 'tc001' | 'tc002') {
    this.server = createServer((request, response) => void this.handle(request, response));
  }

  static async start(uid = 'a4cf12ab34cd', board: 'tc001' | 'tc002' = 'tc001'): Promise<FakeClock> {
    const clock = new FakeClock(uid, board);
    await clock.listen(0);
    return clock;
  }

  get port(): number {
    return (this.server.address() as AddressInfo).port;
  }

  get host(): string {
    return `127.0.0.1:${this.port}`;
  }

  async listen(port: number): Promise<void> {
    await new Promise<void>(resolve => this.server.listen(port, '127.0.0.1', resolve));
  }

  async stop(): Promise<void> {
    this.server.closeAllConnections();
    await new Promise<void>(resolve => this.server.close(() => resolve()));
  }

  sent(method: string, path: string): unknown[] {
    return this.requests.filter(item => item.method === method && item.path === path).map(item => item.body);
  }

  private async handle(request: IncomingMessage, response: ServerResponse): Promise<void> {
    const chunks: Buffer[] = [];
    for await (const chunk of request) {
      chunks.push(chunk as Buffer);
    }
    const raw = Buffer.concat(chunks).toString('utf8');
    const item: FakeRequest = { method: request.method ?? '', path: request.url ?? '', body: raw ? JSON.parse(raw) as unknown : undefined };
    this.requests.push(item);
    const [status, answer] = this.answer(item, request);
    await this.before(item);
    response.writeHead(status, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify(answer));
  }

  private answer({ method, path, body }: FakeRequest, request: IncomingMessage): [number, unknown] {
    const refused = (status: number, code: string, message: string, field?: string): [number, unknown] => [status, { error: { code, message, field } }];
    if (this.login && request.headers.authorization !== `Basic ${Buffer.from(this.login).toString('base64')}`) {
      return refused(401, 'unauthorized', 'authentication required');
    }
    if (this.legacy) {
      return path === '/api/stats' ? [200, { version: '0.98', uid: 'awtrix_1e8d80' }] : [404, 'FileNotFound'];
    }
    if ((method === 'PATCH' || method === 'PUT') && request.headers['content-type'] !== 'application/json') {
      return refused(415, 'unsupportedMediaType', 'wrong content type');
    }
    const data = (body ?? {}) as Record<string, unknown>;
    const page = /^\/api\/v1\/apps\/pushed\/(.*)$/.exec(path)?.[1];
    if (method === 'PUT' && page !== undefined) {
      const unknown = Object.keys(data).find(key => !PAGE_KEYS.has(key));
      if (!/^[A-Za-z0-9_-]{1,32}$/.test(page)) {
        return refused(400, 'invalidName', 'invalid name', 'name');
      }
      if (unknown) {
        return refused(422, 'validationFailed', 'unknown field', unknown);
      }
      this.pages.set(page, data);
      return [200, { ok: true }];
    }
    const removed = /^\/api\/v1\/apps\/([A-Za-z0-9_-]{1,32})$/.exec(path)?.[1];
    if (method === 'DELETE' && removed !== undefined) {
      this.pages.delete(removed);
      return [200, { ok: true }];
    }
    switch (`${method} ${path}`) {
      case 'GET /api/v1/audio/melodies':
        return [200, { melodies: this.melodies.map(name => ({ name, valid: true })) }];
      case 'GET /api/v1/audio/mp3':
        return this.mp3s ? [200, { files: this.mp3s.map(name => ({ name })), scripts: [] }] : refused(404, 'notFound', 'not found');
      case 'GET /api/v1/device':
        return [200, {
          version: '1.3.0',
          uid: this.uid,
          boardType: this.board === 'tc002' ? 'tc002' : 'awtrixng',
          uptimeSeconds: this.uptime,
          brightness: this.brightness,
          matrixPower: this.power,
          ...(this.board === 'tc001' && { temperature: 21.5, humidity: 42, lightLevel: 29.3 }),
        }];
      case 'GET /api/v1/display':
        return [200, { power: this.power, brightness: this.brightness }];
      case 'PATCH /api/v1/display':
        this.power = data['power'] as boolean;
        return [200, { ok: true }];
      case 'PATCH /api/v1/settings': {
        const brightness = data['brightness'];
        if (typeof brightness !== 'number' || !Number.isInteger(brightness) || brightness < 0 || brightness > 255) {
          return refused(422, 'validationFailed', 'out of range', 'brightness');
        }
        this.autoBrightness = (data['autoBrightness'] as boolean | undefined) ?? this.autoBrightness;
        // As on a real clock: with auto-brightness on, the value is saved but not used.
        this.brightness = this.autoBrightness ? this.brightness : brightness;
        return [200, { autoBrightness: this.autoBrightness, brightness }];
      }
      case 'POST /api/v1/notifications': {
        const unknown = Object.keys(data).find(key => !NOTIFICATION_KEYS.has(key));
        if (unknown) {
          return refused(422, 'validationFailed', 'unknown field', unknown);
        }
        this.notifications.push(data);
        return [200, { ok: true }];
      }
      default:
        return refused(404, 'notFound', 'not found');
    }
  }
}
