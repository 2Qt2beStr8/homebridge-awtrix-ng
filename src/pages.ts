import { ClockError } from './client.js';
import type { ClockClient, Page } from './client.js';
import { isMet } from './condition.js';
import type { MessageSettings, ValueSettings } from './config.js';
import { valueText } from './format.js';
import type { FormatOptions, Reading } from './format.js';
import { iconFor, iconImage } from './icons.js';
import { toMessagePage } from './message.js';
import type { Log } from './values.js';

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
    text: value.ownText ?? (value.label ? `${value.label} ${text}` : text),
    // A long text runs through once before the next page comes.
    repeat: 1,
    lifetimeMs: LIFETIME_MS,
    ...(value.durationMs && { durationMs: value.durationMs }),
    ...(value.color && { textColor: value.color }),
    ...(icon && { icon }),
  };
}

/** The pages of one clock: values, and messages that stay. */
export class ClockPages {
  private readonly sent = new Map<string, { text: string; icon: string | undefined; at: number }>();
  private readonly reported = new Set<string>();
  /** When the clock refused a page. It is not asked again right away. */
  private readonly refused = new Map<string, number>();
  /** Pages that are certainly not on the clock, because their condition is not met. */
  private readonly hidden = new Set<string>();
  /** When the condition of a page was last met. */
  private readonly met = new Map<string, number>();
  /** What the debug log says about a page. It is written when it changes. */
  private readonly notes = new Map<string, string>();
  /** Pages from before a restart that are not in the settings any more. */
  private old: string[] = [];

  constructor(
    private readonly client: Pick<ClockClient, 'showPage' | 'removePage'>,
    private readonly values: ValueSettings[],
    private readonly messages: MessageSettings[],
    private readonly format: FormatOptions,
    private readonly log: Pick<Log, 'warn' | 'debug'>,
  ) {}

  /** The names of all pages that this plugin has put on the clock, or can put there. */
  get names(): string[] {
    return [...[...this.messages, ...this.values].map(item => item.page), ...this.old];
  }

  /** Tells which pages were on the clock before a restart. What is not in the settings any more is removed with the next update. */
  setPrevious(names: string[]): void {
    const current = new Set(this.names);
    this.old = names.filter(name => !current.has(name));
  }

  /** The clock has lost all pages, because it has restarted. They are sent again with the next update. */
  reset(): void {
    this.sent.clear();
    this.refused.clear();
  }

  /** Sends what is new or due, and removes what is no longer wanted. */
  async update(read: (source: string) => Reading | undefined, isOn: (message: MessageSettings) => boolean, now = Date.now()): Promise<void> {
    for (const name of this.old) {
      if (!await this.hide(name)) {
        return;
      }
      this.note(name, `Page ${name} was removed, because it is not in the settings any more.`);
    }
    this.old = [];
    for (const message of this.messages) {
      const page = isOn(message) ? toMessagePage(message, LIFETIME_MS) : 'hide';
      if (page === 'hide') {
        this.note(message.page, `Message "${message.name}" is not shown: its switch is off.`);
      }
      if (!await this.apply(message.page, `Message "${message.name}"`, page, now)) {
        return;
      }
    }
    for (const value of this.values) {
      const reading = read(value.source);
      const page = reading && !this.isWanted(value, reading, now) ? 'hide' : toPage(value, reading, this.format);
      if (page === undefined) {
        this.note(value.page, `Value "${value.title}" is not shown: Homebridge has not reported it yet, or the device does not answer.`);
      } else if (page === 'hide') {
        this.note(value.page, `Value "${value.title}" is not shown: "When to show it" does not apply (${reading && valueText(reading, this.format)}).`);
      }
      if (!await this.apply(value.page, `Value "${value.title}"`, page, now)) {
        return;
      }
    }
  }

  /** False if the clock did not answer. That is reported elsewhere, and the other pages would fail, too. */
  private async apply(name: string, label: string, page: Page | 'hide' | undefined, now: number): Promise<boolean> {
    if (page === 'hide') {
      return this.hide(name);
    }
    const last = this.sent.get(name);
    if (!page || now - (this.refused.get(name) ?? -Infinity) < REPEAT_MS
      || (last?.text === page.text && last.icon === page.icon && now - last.at < REPEAT_MS)) {
      return true;
    }
    this.hidden.delete(name);
    this.sent.set(name, { text: page.text, icon: page.icon, at: now });
    try {
      await this.client.showPage(name, page);
      this.refused.delete(name);
      this.note(name, `${label} is shown: ${page.text}`);
    } catch (error) {
      this.sent.delete(name);
      if (!(error instanceof ClockError) || error.kind !== 'refused') {
        return false;
      }
      this.refused.set(name, now);
      const problem = `${label} cannot be shown: ${error.message}.`;
      if (!this.reported.has(problem)) {
        this.reported.add(problem);
        this.log.warn(problem);
      }
    }
    return true;
  }

  private note(name: string, text: string): void {
    if (this.notes.get(name) !== text) {
      this.notes.set(name, text);
      this.log.debug(text);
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
    this.refused.delete(page);
    try {
      await this.client.removePage(page);
      this.hidden.add(page);
      return true;
    } catch (error) {
      return error instanceof ClockError && error.kind === 'refused';
    }
  }
}
