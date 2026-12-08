import { intlLocale, type Locale } from "@/i18n/config";
import { BUSINESS } from "./defaults";
import type { OpeningHour } from "./types";

/** Display order for the Iraqi week, which starts on Saturday. */
export const WEEK_ORDER = [6, 0, 1, 2, 3, 4, 5] as const;

const WEEKDAY_INDEX: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

/** Current weekday and minutes since midnight in Baghdad. */
export function baghdadNow(date: Date = new Date()): { day: number; minutes: number } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: BUSINESS.timeZone,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return {
    day: WEEKDAY_INDEX[get("weekday")] ?? 0,
    minutes: Number(get("hour")) * 60 + Number(get("minute")),
  };
}

/** Whether the store is open at the given moment (handles closing times after midnight). */
export function isOpenAt(hours: OpeningHour[], date: Date = new Date()): boolean {
  const { day, minutes } = baghdadNow(date);
  const today = hours.find((h) => h.day === day);
  const yesterday = hours.find((h) => h.day === (day + 6) % 7);

  if (today && !today.closed) {
    const open = toMinutes(today.open);
    const close = toMinutes(today.close);
    if (close > open ? minutes >= open && minutes < close : minutes >= open) return true;
  }
  // Late opening from the previous day that runs past midnight
  if (yesterday && !yesterday.closed) {
    const open = toMinutes(yesterday.open);
    const close = toMinutes(yesterday.close);
    if (close <= open && minutes < close) return true;
  }
  return false;
}

export function weekdayName(locale: Locale, day: number, style: "long" | "short" = "long"): string {
  // 2024-01-07 was a Sunday (day 0)
  const date = new Date(Date.UTC(2024, 0, 7 + day, 12));
  return new Intl.DateTimeFormat(intlLocale[locale], { weekday: style, timeZone: "UTC" }).format(date);
}

export function formatTime(locale: Locale, hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  const date = new Date(Date.UTC(2024, 0, 1, h || 0, m || 0));
  return new Intl.DateTimeFormat(intlLocale[locale], {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  }).format(date);
}

export function sortedHours(hours: OpeningHour[]): OpeningHour[] {
  return WEEK_ORDER.map(
    (day) => hours.find((h) => h.day === day) ?? { day, open: "10:00", close: "22:00", closed: true },
  );
}

/** Groups consecutive days with identical hours, e.g. "Saturday – Thursday". */
export function groupHours(hours: OpeningHour[]): { days: number[]; hour: OpeningHour }[] {
  const groups: { days: number[]; hour: OpeningHour }[] = [];
  for (const h of sortedHours(hours)) {
    const last = groups[groups.length - 1];
    if (last && last.hour.closed === h.closed && (h.closed || (last.hour.open === h.open && last.hour.close === h.close))) {
      last.days.push(h.day);
    } else {
      groups.push({ days: [h.day], hour: h });
    }
  }
  return groups;
}
