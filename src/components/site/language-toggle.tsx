"use client";

import Link from "next/link";
import { useState } from "react";
import { cn } from "@/lib/utils";

type LanguageToggleProps = {
  locale: string;
  switchHref: string;
  onSwitch?: () => void;
  label: string;
  className?: string;
};

const OPTIONS = {
  ar: { short: "ع", lang: "ar" },
  en: { short: "EN", lang: "en" },
} as const;

/**
 * Single control that switches EN ↔ AR: a pill holding both languages, the current one on a gold
 * thumb. Hovering or focusing it slides the thumb over to the other language before you follow it.
 *
 * Its name starts with the two labels it shows ("EN ع — Switch to Arabic"), so speech input ("click
 * EN") finds it. The page's query string (the catalog's collection filter and search) comes along:
 * it is read from the address when the visitor reaches for the pill (pointer, touch or focus), not
 * during render, so the server markup stays the bare path and no Suspense boundary is needed.
 */
export function LanguageToggle({ locale, switchHref, onSwitch, label, className }: LanguageToggleProps) {
  const current = locale === "ar" ? OPTIONS.ar : OPTIONS.en;
  const next = locale === "ar" ? OPTIONS.en : OPTIONS.ar;
  /** The query read for this path (a stale one from the previous page is ignored). */
  const [read, setRead] = useState({ path: switchHref, query: "" });
  const query = read.path === switchHref ? read.query : "";
  const readQuery = () => {
    const search = window.location.search;
    if (search !== query) setRead({ path: switchHref, query: search });
  };

  return (
    <Link
      href={`${switchHref}${query}`}
      onClick={onSwitch}
      onPointerEnter={readQuery}
      onPointerDown={readQuery}
      onFocus={readQuery}
      hrefLang={next.lang}
      className={cn("chrome-lang", className)}
    >
      <span aria-hidden="true" className="chrome-lang__thumb" />
      <span lang={current.lang} className="chrome-lang__opt is-current">
        {current.short}
      </span>{" "}
      <span lang={next.lang} className="chrome-lang__opt is-next">
        {next.short}
      </span>
      <span className="sr-only"> — {label}</span>
    </Link>
  );
}
