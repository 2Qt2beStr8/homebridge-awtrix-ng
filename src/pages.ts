import { ClockError } from './client.js';
import type { ClockClient, Page } from './client.js';
import { isMet } from './condition.js';
import type { ValueSettings } from './config.js';
import { valueText } from './format.js';
import type { FormatOptions, Reading } from './format.js';
import { iconFor, iconImage } from './icons.js';

/** A page that does not change is sent again this often. A clock forgets its pages when it restarts. */
export const REPEAT_MS = 120_000;
/** The clock removes a page that is no longer sent: the value is gone, or Homebridge has stopped. An old value would be misleading. */
export const LIFETIME_MS = 300_000;
/** A value that moves around its limit does not make the page come and go all the time. */
export const HOLD_MS = 30_000;

function pageIcon({ icon }: ValueSettings, reading: Reading): string | undefined {
  switch (icon?.kind) {
    case 'auto':
      return iconImage(iconFor(reading));
    case 'builtin':
      return iconImage(icon.name);
    default:
      return icon?.name;
  }
}

export function toPage(value: ValueSettings, reading: Reading | undefined, format: FormatOptions): Page | undefined {
  const text = reading && valueText(reading, format);
  if (!reading || text === undefined) {
    return undefined;
  }
  const icon = pageIcon(value, reading);
  return {
    text: value.label ? `${value.label} ${text}` : text,
    // A long text runs through once before the next page comes.
    repeat: 1,
    lifetimeMs: LIFETIME_MS,
    ...(value.color && { textColor: value.color }),
    ...(icon && { icon }),
  };
}

/** The value pages of one clock. */
export class ClockPages {
  private readonly sent = new Map<string, { text: string; icon: string | undefined; at: number }>();
  private readonly reported = new Set<string>();
  /** Pages that are certainly not on the clock, because their condition is not met. */
  private readonly hidden = new Set<string>();
  /** When the condition of a page was last met. */
  private readonly met = new Map<string, number>();

  constructor(
    private readonly client: Pick<ClockClient, 'showPage' | 'removePage'>,
    private readonly values: ValueSettings[],
    private readonly format: FormatOptions,
    private readonly warn: (message: string) => void,
  ) {}

  /** The clock has lost all pages, because it has restarted. They are sent again with the next update. */
  reset(): void {
    this.sent.clear();
  }

  /** Sends what is new or due. */
  async update(read: (source: string) => Reading | undefined, now = Date.now()): Promise<void> {
    for (const value of this.values) {
      const reading = read(value.source);
      if (reading && !this.isWanted(value, reading, now)) {
        if (!await this.hide(value.page)) {
          return;
        }
        continue;
      }
      const page = toPage(value, reading, this.format);
      const last = this.sent.get(value.page);
      if (!page || (last?.text === page.text && last.icon === page.icon && now - last.at < REPEAT_MS)) {
        continue;
      }
      this.hidden.delete(value.page);
      this.sent.set(value.page, { text: page.text, icon: page.icon, at: now });
      try {
        await this.client.showPage(value.page, page);
      } catch (error) {
        this.sent.delete(value.page);
        if (!(error instanceof ClockError) || error.kind !== 'refused') {
          // The clock is offline. That is reported elsewhere, and the other pages would fail, too.
          return;
        }
        const message = `Value "${value.title}" cannot be shown: ${error.message}.`;
        if (!this.reported.has(message)) {
          this.reported.add(message);
          this.warn(message);
        }
      }
    }
  }

  /** Without a value, the page is left alone. It disappears by itself after its lifetime. */
  private isWanted({ condition, page }: ValueSettings, reading: Reading, now: number): boolean {
    if (!condition) {
      return true;
    }
    const met = isMet(condition, reading, this.format.fahrenheit);
    if (met) {
      this.met.set(page, now);
    }
    const hold = condition.kind === 'above' || condition.kind === 'below' ? HOLD_MS : 0;
    return met !== false || now - (this.met.get(page) ?? -Infinity) < hold;
  }

  /** Also removes a page that is left from before a restart of Homebridge. False if the clock did not answer. */
  private async hide(page: string): Promise<boolean> {
    if (this.hidden.has(page)) {
      return true;
    }
    this.sent.delete(page);
    try {
      await this.client.removePage(page);
      this.hidden.add(page);
      return true;
    } catch (error) {
      return error instanceof ClockError && error.kind === 'refused';
    }
  }
}
