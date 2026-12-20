"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useI18n } from "@/components/providers";

/** Local copy until the dictionaries carry it. */
const COPY = {
  ar: { back: "المجموعات السابقة", forward: "المجموعات التالية" },
  en: { back: "Previous collections", forward: "Next collections" },
} as const;

/**
 * A sideways row of collection arches (snap-scrolling, swipeable on touch) with a heading and, on
 * pointer devices, two buttons that step it back and forward in the reading direction.
 */
export function CollectionRail({ heading, actions, children }: { heading: ReactNode; actions?: ReactNode; children: ReactNode }) {
  const { locale, dir } = useI18n();
  const copy = COPY[locale];
  const railRef = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });

  const measure = useCallback(() => {
    const rail = railRef.current;
    if (!rail) return;
    // scrollLeft runs negative in right-to-left rows: compare magnitudes.
    const travelled = Math.abs(rail.scrollLeft);
    const max = rail.scrollWidth - rail.clientWidth;
    setEdges({ start: travelled <= 4, end: travelled >= max - 4 });
  }, []);

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    measure();
    rail.addEventListener("scroll", measure, { passive: true });
    const ro = new ResizeObserver(measure);
    ro.observe(rail);
    return () => {
      rail.removeEventListener("scroll", measure);
      ro.disconnect();
    };
  }, [measure]);

  const step = (forward: boolean) => {
    const rail = railRef.current;
    if (!rail) return;
    const item = rail.firstElementChild as HTMLElement | null;
    const gap = Number.parseFloat(getComputedStyle(rail).columnGap) || 0;
    const width = item ? item.offsetWidth + gap : rail.clientWidth * 0.8;
    const by = Math.max(width, Math.floor((rail.clientWidth - gap) / width) * width);
    const sign = (forward ? 1 : -1) * (dir === "rtl" ? -1 : 1);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    rail.scrollBy({ left: sign * by, behavior: reduce ? "auto" : "smooth" });
  };

  const scrollable = !(edges.start && edges.end);

  return (
    <div>
      <div className="flex items-end justify-between gap-6">
        <div className="min-w-0">{heading}</div>
        <div className="flex shrink-0 items-center gap-3">
          {actions}
          {scrollable && (
            <div className="hidden items-center gap-2 [@media(hover:hover)]:flex">
              <button
                type="button"
                className="catalog-rail-btn"
                onClick={() => step(false)}
                disabled={edges.start}
                aria-label={copy.back}
              >
                <ArrowLeft className="flip-rtl size-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                className="catalog-rail-btn"
                onClick={() => step(true)}
                disabled={edges.end}
                aria-label={copy.forward}
              >
                <ArrowRight className="flip-rtl size-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>
      <div
        ref={railRef}
        className="catalog-rail no-scrollbar -mx-5 mt-10 px-5 [scroll-padding-inline:1.25rem] sm:-mx-8 sm:px-8 sm:[scroll-padding-inline:2rem] lg:-mx-14 lg:mt-12 lg:px-14 lg:[scroll-padding-inline:3.5rem]"
      >
        {children}
      </div>
    </div>
  );
}
