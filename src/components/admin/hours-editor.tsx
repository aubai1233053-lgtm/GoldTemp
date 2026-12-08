"use client";

import { useState } from "react";
import type { AdminDictionary } from "@/i18n/admin";
import type { OpeningHour } from "@/lib/types";
import { cn } from "@/lib/utils";
import { FieldError } from "./form";

/** Weekly opening hours, in Iraqi week order (Saturday first). */
export function HoursEditor({
  hours,
  dayNames,
  t,
}: {
  hours: OpeningHour[];
  dayNames: Record<number, string>;
  t: AdminDictionary["settings"];
}) {
  const [closed, setClosed] = useState<Record<number, boolean>>(() => Object.fromEntries(hours.map((h) => [h.day, h.closed])));

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[28rem] border-collapse text-sm">
        <thead>
          <tr className="border-b border-[#241f18] text-xs text-mist">
            <th scope="col" className="py-2 text-start font-normal">
              <span className="sr-only">{t.day}</span>
            </th>
            <th scope="col" className="px-2 py-2 text-start font-normal">{t.opens}</th>
            <th scope="col" className="px-2 py-2 text-start font-normal">{t.closes}</th>
            <th scope="col" className="py-2 text-end font-normal">{t.closed}</th>
          </tr>
        </thead>
        <tbody>
          {hours.map((h) => {
            const isClosed = closed[h.day];
            return (
              <tr key={h.day} className="border-b border-[#241f18]/60 last:border-0">
                <th scope="row" className="py-3 pe-3 text-start font-normal text-ivory">
                  {dayNames[h.day]}
                  <FieldError name={`hours-${h.day}`} className="mt-1" />
                </th>
                <td className={cn("px-2 py-3 transition-opacity", isClosed && "opacity-35")}>
                  <input
                    type="time"
                    name={`open-${h.day}`}
                    defaultValue={h.open}
                    aria-label={`${dayNames[h.day]} — ${t.opens}`}
                    className="admin-input w-36 tabular-nums"
                    dir="ltr"
                  />
                </td>
                <td className={cn("px-2 py-3 transition-opacity", isClosed && "opacity-35")}>
                  <input
                    type="time"
                    name={`close-${h.day}`}
                    defaultValue={h.close}
                    aria-label={`${dayNames[h.day]} — ${t.closes}`}
                    className="admin-input w-36 tabular-nums"
                    dir="ltr"
                  />
                </td>
                <td className="py-3 text-end">
                  <input
                    type="checkbox"
                    name={`closed-${h.day}`}
                    defaultChecked={h.closed}
                    onChange={(e) => setClosed((c) => ({ ...c, [h.day]: e.target.checked }))}
                    aria-label={`${dayNames[h.day]} — ${t.closed}`}
                    className="size-5 cursor-pointer accent-[#c6a15b]"
                  />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
