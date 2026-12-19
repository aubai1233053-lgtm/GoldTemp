"use client";

import { useSyncExternalStore } from "react";
import { useI18n } from "@/components/providers";
import { baghdadNow, formatTime, isOpenAt } from "@/lib/hours";
import type { OpeningHour } from "@/lib/types";
import { cn } from "@/lib/utils";

// Re-evaluate once a minute; the server snapshot is "unknown" so nothing time-based is prerendered.
function subscribe(callback: () => void) {
  const id = window.setInterval(callback, 60_000);
  return () => window.clearInterval(id);
}

function useMinuteKey(): number | null {
  return useSyncExternalStore(
    subscribe,
    () => Math.floor(Date.now() / 60_000),
    () => null,
  );
}

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * "Open now / Closed now" badge computed in the visitor's browser using Baghdad time. Open: a molten
 * dot that breathes; closed: a still, quiet dot.
 */
export function OpenStatus({ hours, className }: { hours: OpeningHour[]; className?: string }) {
  const { t } = useI18n();
  const minute = useMinuteKey();
  // Same box before hydration, so nothing shifts when the status arrives.
  if (minute === null) return <span className={cn("open-status", className)} data-pending="" aria-hidden="true" />;
  const open = isOpenAt(hours, new Date(minute * 60_000));
  return (
    <span className={cn("open-status", className)} data-open={open ? "" : undefined}>
      <span className="open-status-dot" aria-hidden="true" />
      {open ? t.hours.openNow : t.hours.closedNow}
    </span>
  );
}

/** The current time in Baghdad ("7:42 pm"), refreshed every minute; nothing on the server. */
export function BaghdadClock({ className }: { className?: string }) {
  const { locale } = useI18n();
  const minute = useMinuteKey();
  if (minute === null) return null;
  const { minutes } = baghdadNow(new Date(minute * 60_000));
  const hhmm = `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
  return (
    <time className={className} dateTime={hhmm}>
      {formatTime(locale, hhmm)}
    </time>
  );
}

/** Highlights today's row in an hours table. */
export function useBaghdadDay(): number | null {
  const minute = useMinuteKey();
  return minute === null ? null : baghdadNow(new Date(minute * 60_000)).day;
}

/** Minutes since midnight in Baghdad (null on the server), refreshed every minute. */
export function useBaghdadMinutes(): number | null {
  const minute = useMinuteKey();
  return minute === null ? null : baghdadNow(new Date(minute * 60_000)).minutes;
}
