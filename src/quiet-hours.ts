/** A daily period in minutes after midnight, local time. The end may be on the next day. */
export interface QuietHours {
  start: number;
  end: number;
}

/** Minutes after midnight of a time such as "22:30". Undefined if it is not a time. */
export function parseTime(text: string): number | undefined {
  const match = /^(\d{1,2}):(\d{2})$/.exec(text.trim());
  if (!match) {
    return undefined;
  }
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  return hours < 24 && minutes < 60 ? hours * 60 + minutes : undefined;
}

/** The start belongs to the period, the end does not. */
export function isQuiet(hours: QuietHours | undefined, now: Date): boolean {
  if (!hours) {
    return false;
  }
  const minute = now.getHours() * 60 + now.getMinutes();
  return hours.start < hours.end
    ? minute >= hours.start && minute < hours.end
    : minute >= hours.start || minute < hours.end;
}
