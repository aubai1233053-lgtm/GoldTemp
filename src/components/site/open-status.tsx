"use client";

import { useSyncExternalStore } from "react";
import { useI18n } from "@/components/providers";
import { baghdadNow, isOpenAt } from "@/lib/hours";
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

/** "Open now / Closed now" badge computed in the visitor's browser using Baghdad time. */
export function OpenStatus({ hours, className }: { hours: OpeningHour[]; className?: string }) {
  const { t } = useI18n();
  const minute = useMinuteKey();
  if (minute === null) return <span className={cn("inline-block h-6 w-24", className)} aria-hidden="true" />;
  const open = isOpenAt(hours, new Date(minute * 60_000));
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 border px-3 py-1 text-[0.7rem] tracking-[0.18em] uppercase [:lang(ar)_&]:text-xs [:lang(ar)_&]:tracking-normal",
        open ? "border-success/40 text-success" : "border-mist/30 text-mist",
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", open ? "bg-success" : "bg-mist")} aria-hidden="true" />
      {open ? t.hours.openNow : t.hours.closedNow}
    </span>
  );
}

/** Highlights today's row in an hours table. */
export function useBaghdadDay(): number | null {
  const minute = useMinuteKey();
  return minute === null ? null : baghdadNow(new Date(minute * 60_000)).day;
}
