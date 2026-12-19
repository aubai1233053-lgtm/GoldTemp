"use client";

import { useInView } from "motion/react";
import { useEffect, useRef, type CSSProperties } from "react";
import { useI18n } from "@/components/providers";
import { cn } from "@/lib/utils";
import { useBaghdadDay, useBaghdadMinutes } from "./open-status";

export type HoursRow = {
  day: number;
  label: string;
  value: string;
  closed: boolean;
  /** "HH:MM" opening and closing times (optional): place the "now" bead on today's line. */
  open?: string;
  close?: string;
};

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}

/** Share of today's opening hours already past (0–1), or null when the store is not open now. */
function dayProgress(row: HoursRow, minutes: number | null): number | null {
  if (minutes === null || row.closed || !row.open || !row.close) return null;
  const open = toMinutes(row.open);
  let close = toMinutes(row.close);
  if (close <= open) close += 24 * 60; // closes after midnight
  if (minutes < open || minutes >= close) return null;
  return (minutes - open) / (close - open);
}

/**
 * Opening hours with today's row highlighted (rows are formatted on the server). The hairlines draw
 * in from the reading start when the table scrolls into view; today's row is lit by a soft gold light
 * and, while the store is open, a molten bead marks how far the day has gone.
 */
export function HoursTable({ rows, className }: { rows: HoursRow[]; className?: string }) {
  const { t } = useI18n();
  const today = useBaghdadDay();
  const minutes = useBaghdadMinutes();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.3 });

  // Hydrated: the CSS failsafe (lines drawn after a few seconds without JavaScript running) can go.
  useEffect(() => {
    ref.current?.setAttribute("data-armed", "");
  }, []);

  return (
    <div ref={ref} className={cn("hours", className)} data-drawn={inView ? "" : undefined}>
      <table className="hours-table w-full text-sm">
        <tbody>
          {rows.map((row, i) => {
            const isToday = today === row.day;
            const progress = isToday ? dayProgress(row, minutes) : null;
            return (
              <tr key={row.day} className="hours-row" data-today={isToday ? "" : undefined} style={{ "--i": i } as CSSProperties}>
                <th scope="row" className="hours-day">
                  {isToday && <span className="hours-glow" aria-hidden="true" />}
                  <span className="hours-day-name">{row.label}</span>
                  {isToday && (
                    <span className="hours-today">
                      <span className="hours-today-mark" aria-hidden="true" />
                      {t.hours.today}
                    </span>
                  )}
                  {(i < rows.length - 1 || isToday) && <span className="hours-rule" data-reveal="" aria-hidden="true" />}
                  {progress !== null && (
                    <span className="hours-bead" aria-hidden="true" style={{ "--p": progress.toFixed(4) } as CSSProperties} />
                  )}
                </th>
                <td className={cn("hours-time", row.closed && "hours-time--closed")}>{row.value}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
