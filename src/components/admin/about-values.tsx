"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import type { AdminDictionary } from "@/i18n/admin";
import type { AboutValue } from "@/lib/types";
import { TextField } from "./form";

type Row = AboutValue & { key: number };

/** Repeater for the "philosophy" values on the About page (submitted as parallel arrays). */
export function AboutValuesEditor({ initial, t, common }: { initial: AboutValue[]; t: AdminDictionary["about"]; common: AdminDictionary["common"] }) {
  const [rows, setRows] = useState<Row[]>(() => initial.map((v, i) => ({ ...v, key: i })));
  const [nextKey, setNextKey] = useState(initial.length);

  function move(index: number, delta: number) {
    setRows((current) => {
      const copy = [...current];
      const target = index + delta;
      if (target < 0 || target >= copy.length) return current;
      [copy[index], copy[target]] = [copy[target], copy[index]];
      return copy;
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <ol className="flex flex-col gap-4">
        {rows.map((row, index) => (
          <li key={row.key} className="border border-[#241f18] bg-ink p-4 sm:p-5">
            <div className="mb-4 flex items-center justify-between gap-3">
              <span className="font-display text-lg tabular-nums text-gold">{String(index + 1).padStart(2, "0")}</span>
              <div className="flex items-center gap-1.5">
                <button type="button" className="admin-icon-btn" onClick={() => move(index, -1)} disabled={index === 0} aria-label={common.moveUp} title={common.moveUp}>
                  <ArrowUp className="size-4" aria-hidden />
                </button>
                <button
                  type="button"
                  className="admin-icon-btn"
                  onClick={() => move(index, 1)}
                  disabled={index === rows.length - 1}
                  aria-label={common.moveDown}
                  title={common.moveDown}
                >
                  <ArrowDown className="size-4" aria-hidden />
                </button>
                <button
                  type="button"
                  className="admin-icon-btn hover:!border-danger hover:!text-danger"
                  onClick={() => setRows((current) => current.filter((r) => r.key !== row.key))}
                  aria-label={t.removeValue}
                  title={t.removeValue}
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </div>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <TextField name="valueTitleAr" label={t.valueTitleAr} lang="ar" defaultValue={row.titleAr} maxLength={120} />
              <TextField name="valueTitleEn" label={t.valueTitleEn} lang="en" defaultValue={row.titleEn} maxLength={120} />
              <TextField name="valueTextAr" label={t.valueTextAr} lang="ar" defaultValue={row.textAr} multiline rows={3} maxLength={600} />
              <TextField name="valueTextEn" label={t.valueTextEn} lang="en" defaultValue={row.textEn} multiline rows={3} maxLength={600} />
            </div>
          </li>
        ))}
      </ol>
      {rows.length < 12 ? (
        <button
          type="button"
          className="admin-btn self-start"
          onClick={() => {
            setRows((current) => [...current, { key: nextKey, titleAr: "", titleEn: "", textAr: "", textEn: "" }]);
            setNextKey((k) => k + 1);
          }}
        >
          <Plus className="size-4" aria-hidden />
          {t.addValue}
        </button>
      ) : null}
    </div>
  );
}
