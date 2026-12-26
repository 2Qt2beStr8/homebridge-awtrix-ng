import { ClockError } from './client.js';
import type { ClockClient, Page } from './client.js';
import type { ValueSettings } from './config.js';
import { valueText } from './format.js';
import type { FormatOptions, Reading } from './format.js';
import { iconFor, iconImage } from './icons.js';

/** A page that does not change is sent again this often. A clock forgets its pages when it restarts. */
export const REPEAT_MS = 120_000;
/** The clock removes a page that is no longer sent: the value is gone, or Homebridge has stopped. An old value would be misleading. */
export const LIFETIME_MS = 300_000;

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

  constructor(
    private readonly client: Pick<ClockClient, 'showPage'>,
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
      const page = toPage(value, read(value.source), this.format);
      const last = this.sent.get(value.page);
      if (!page || (last?.text === page.text && last.icon === page.icon && now - last.at < REPEAT_MS)) {
        continue;
      }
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
}
