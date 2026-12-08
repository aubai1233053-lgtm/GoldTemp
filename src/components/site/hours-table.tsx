"use client";

import { useI18n } from "@/components/providers";
import { cn } from "@/lib/utils";
import { useBaghdadDay } from "./open-status";

export type HoursRow = { day: number; label: string; value: string; closed: boolean };

/** Opening hours with today's row highlighted (rows are formatted on the server). */
export function HoursTable({ rows, className }: { rows: HoursRow[]; className?: string }) {
  const { t } = useI18n();
  const today = useBaghdadDay();
  return (
    <table className={cn("w-full text-sm", className)}>
      <tbody>
        {rows.map((row) => {
          const isToday = today === row.day;
          return (
            <tr key={row.day} className={cn("border-b border-line/70 last:border-0", isToday && "text-gold-light")}>
              <th scope="row" className="py-3 text-start font-normal text-ivory/75">
                <span className={cn(isToday && "text-gold-light")}>{row.label}</span>
                {isToday && (
                  <span className="ms-3 text-[0.62rem] tracking-[0.2em] text-gold uppercase [:lang(ar)_&]:text-xs [:lang(ar)_&]:tracking-normal">
                    {t.hours.today}
                  </span>
                )}
              </th>
              <td className={cn("py-3 text-end tabular-nums", row.closed ? "text-mist" : "text-ivory")}>{row.value}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
