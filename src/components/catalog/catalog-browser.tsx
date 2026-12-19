"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useDeferredValue, useEffect, useId, useMemo, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import { EmptyNiche } from "@/components/catalog/empty-niche";
import { PieceCard } from "@/components/catalog/piece-card";
import { useI18n } from "@/components/providers";
import { pick, type Locale } from "@/i18n/config";
import { formatNumber, normalizeSearch, plural } from "@/i18n/format";
import type { CollectionRef, PieceDTO } from "@/lib/types";

type CatalogBrowserProps = {
  pieces: PieceDTO[];
  collections: CollectionRef[];
};

const ALL = "all";
const LUXE = [0.22, 1, 0.36, 1] as const;

/** Cards glide to their new places; leaving cards sink and fade, arriving ones open their arch. */
const CARD_TRANSITION = {
  layout: { duration: 0.85, ease: LUXE },
  opacity: { duration: 0.45, ease: "linear" },
  scale: { duration: 0.85, ease: LUXE },
} as const;
const CARD_EXIT = { duration: 0.5, ease: [0.4, 0, 0.2, 1] } as const;
/** Reduced motion: no travel (MotionConfig drops transforms), only short fades. */
const QUICK = { duration: 0.2, ease: "linear" } as const;

export function CatalogBrowser({ pieces, collections }: CatalogBrowserProps) {
  const { locale, t } = useI18n();
  const reduce = useReducedMotion();
  const [active, setActive] = useState<string>(ALL);
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const inputRef = useRef<HTMLInputElement>(null);
  const searchId = useId();

  // Restore filter/search from the URL (shareable links), then keep the URL in sync.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const c = params.get("collection");
    const q = params.get("q");
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync from the URL after hydration
    if (c && collections.some((col) => col.slug === c)) setActive(c);
    if (q) setQuery(q);
  }, [collections]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (active === ALL) params.delete("collection");
    else params.set("collection", active);
    if (deferredQuery.trim()) params.set("q", deferredQuery.trim());
    else params.delete("q");
    const qs = params.toString();
    window.history.replaceState(null, "", `${window.location.pathname}${qs ? `?${qs}` : ""}`);
  }, [active, deferredQuery]);

  const index = useMemo(
    () =>
      pieces.map((p) => ({
        piece: p,
        haystack: normalizeSearch(
          [p.titleAr, p.titleEn, p.referenceNumber ?? "", p.collection?.nameAr ?? "", p.collection?.nameEn ?? ""].join(" "),
        ),
      })),
    [pieces],
  );

  const results = useMemo(() => {
    const q = normalizeSearch(deferredQuery);
    return index
      .filter(({ piece }) => active === ALL || piece.collection?.slug === active)
      .filter(({ haystack }) => !q || q.split(" ").every((word) => haystack.includes(word)))
      .map(({ piece }) => piece);
  }, [index, active, deferredQuery]);

  const counts = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of pieces) if (p.collection) map.set(p.collection.slug, (map.get(p.collection.slug) ?? 0) + 1);
    return map;
  }, [pieces]);

  const filters = [{ slug: ALL, label: t.collections.all, count: pieces.length }].concat(
    collections
      .map((c) => ({ slug: c.slug, label: pick(locale, c.nameAr, c.nameEn), count: counts.get(c.slug) ?? 0 }))
      // Collections without published pieces would only lead to an empty result.
      .filter((f) => f.count > 0 || f.slug === active),
  );

  const catalogEmpty = pieces.length === 0;
  const filtered = active !== ALL || deferredQuery.trim().length > 0;

  const reset = () => {
    setActive(ALL);
    setQuery("");
  };

  const choose = (slug: string, chip: HTMLElement) => {
    setActive(slug);
    // Where the chips scroll sideways (phones, tablets), bring the chosen one fully into view —
    // moving only the row, never the page.
    const row = chip.parentElement;
    if (!row || row.scrollWidth <= row.clientWidth) return;
    const r = row.getBoundingClientRect();
    const c = chip.getBoundingClientRect();
    const pad = 28;
    const delta = c.left < r.left + pad ? c.left - r.left - pad : c.right > r.right - pad ? c.right - r.right + pad : 0;
    if (delta === 0) return;
    row.scrollBy({ left: delta, behavior: reduce ? "auto" : "smooth" });
  };

  const clearSearch = () => {
    setQuery("");
    inputRef.current?.focus();
  };

  return (
    <div>
      {/* Filter bar — large touch targets */}
      <div className="-mx-5 border-y border-line/70 px-5 sm:-mx-8 sm:px-8 lg:-mx-14 lg:px-14">
        <motion.div
          layoutScroll
          role="group"
          aria-label={t.collections.filterLabel}
          className="catalog-chips no-scrollbar py-2.5 lg:py-3.5"
        >
          {filters.map((f) => {
            const selected = active === f.slug;
            return (
              <button
                key={f.slug}
                type="button"
                onClick={(e) => choose(f.slug, e.currentTarget)}
                aria-pressed={selected}
                className="catalog-chip"
              >
                {selected && (
                  <motion.span
                    layoutId="catalog-chip-indicator"
                    aria-hidden="true"
                    className="catalog-chip-ind"
                    style={{ borderRadius: 999 }}
                    transition={{ type: "spring", stiffness: 380, damping: 34, mass: 0.9 }}
                  >
                    <span key={f.slug} className="catalog-chip-glint" />
                  </motion.span>
                )}
                <span>{f.label}</span>
                <span className="catalog-chip-count">{f.count}</span>
              </button>
            );
          })}
        </motion.div>
      </div>

      <div className="mt-9 flex flex-col gap-7 sm:mt-12 sm:flex-row sm:items-end sm:justify-between sm:gap-10">
        <div className="flex min-h-12 items-end justify-between gap-6 sm:justify-start sm:gap-8">
          <ResultCount locale={locale} n={results.length} label={plural(locale, results.length, t.collections.count)} />
          <AnimatePresence initial={false}>
            {filtered && !catalogEmpty && results.length > 0 && (
              <motion.button
                key="reset"
                type="button"
                onClick={reset}
                className="link-line mb-1 shrink-0 text-sm text-mist hover:text-ivory [:lang(ar)_&]:text-[0.9375rem]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35 }}
              >
                {t.collections.resetFilters}
              </motion.button>
            )}
          </AnimatePresence>
        </div>

        <div className="catalog-search w-full sm:w-72 lg:w-80" data-filled={query ? "" : undefined}>
          <label htmlFor={searchId} className="sr-only">
            {t.collections.searchLabel}
          </label>
          <Search className="catalog-search-icon" aria-hidden="true" />
          <input
            ref={inputRef}
            id={searchId}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape" && query) {
                e.preventDefault();
                setQuery("");
              }
            }}
            placeholder={t.collections.searchPlaceholder}
            className="catalog-search-input"
            enterKeyHint="search"
            autoComplete="off"
          />
          <span aria-hidden="true" className="catalog-search-rule" />
          <span aria-hidden="true" className="catalog-search-draw" />
          <AnimatePresence initial={false}>
            {query && (
              <motion.button
                key="clear"
                type="button"
                onClick={clearSearch}
                aria-label={t.collections.clearSearch}
                className="catalog-search-clear"
                initial={{ opacity: 0, rotate: -90, scale: 0.6 }}
                animate={{ opacity: 1, rotate: 0, scale: 1 }}
                exit={{ opacity: 0, rotate: 90, scale: 0.6 }}
                transition={{ duration: 0.35, ease: LUXE }}
              >
                <X className="size-4" aria-hidden="true" />
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="catalog-wall mt-12 sm:mt-16">
        <div
          className="catalog-grid"
          data-tail2={results.length > 0 ? (results.length - 1) % 2 : undefined}
          data-tail3={results.length > 0 ? (results.length - 1) % 3 : undefined}
        >
          <AnimatePresence mode="popLayout" initial={false}>
            {results.map((piece, i) => (
              <motion.div
                key={piece.id}
                layout="position"
                data-c2={i % 2}
                data-c3={i % 3}
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.94, transition: reduce ? QUICK : CARD_EXIT }}
                transition={reduce ? QUICK : CARD_TRANSITION}
              >
                <PieceCard
                  piece={piece}
                  locale={locale}
                  referenceLabel={t.piece.reference}
                  viewLabel={t.ui.view}
                  eager={i < 3}
                  index={i}
                />
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        <AnimatePresence initial={false}>
          {results.length === 0 && (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: reduce ? QUICK : { duration: 0.6, delay: 0.15 } }}
              exit={{ opacity: 0, transition: QUICK }}
              className="flex min-h-[40vh] flex-col items-center justify-center pt-6 pb-28 text-center"
            >
              <EmptyNiche />
              <h2 className="display mt-10 text-4xl text-ivory sm:text-5xl">
                {catalogEmpty ? t.collections.emptyCatalogTitle : t.collections.emptyTitle}
              </h2>
              <p className="mt-5 max-w-md text-mist [:lang(ar)_&]:mt-7 [:lang(ar)_&]:text-[1.0625rem] [:lang(ar)_&]:leading-[1.9]">
                {catalogEmpty ? t.collections.emptyCatalogText : t.collections.emptyText}
              </p>
              {filtered && !catalogEmpty ? (
                <button type="button" onClick={reset} className="btn btn-outline mt-10 min-h-11">
                  {t.collections.resetFilters}
                </button>
              ) : null}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/**
 * "26 pieces", with the figure set large and rolling to its new value (up when the list grows, down
 * when it shrinks). Screen readers get the plain sentence through a polite live region.
 */
function ResultCount({ locale, n, label }: { locale: Locale; n: number; label: string }) {
  const [prev, setPrev] = useState(n);
  const [direction, setDirection] = useState(0);
  if (n !== prev) {
    setPrev(n);
    setDirection(n > prev ? 1 : -1);
  }

  const figure = formatNumber(locale, n);
  const at = n > 0 ? label.indexOf(figure) : -1;
  const before = at >= 0 ? label.slice(0, at).trim() : "";
  const after = at >= 0 ? label.slice(at + figure.length).trim() : "";

  return (
    <div>
      <p className="sr-only" aria-live="polite">
        {label}
      </p>
      <p className="catalog-count" aria-hidden="true">
        {at >= 0 ? (
          <>
            {before && <span>{before}</span>}
            <Roll value={figure} direction={direction} className="catalog-count-num" />
            {after && <Roll value={after} direction={direction} />}
          </>
        ) : (
          <Roll value={label} direction={direction} />
        )}
      </p>
    </div>
  );
}

function Roll({ value, direction, className }: { value: string; direction: number; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <span className="catalog-roll">
      <AnimatePresence initial={false} custom={direction} mode="popLayout">
        <motion.span
          key={value}
          className={className}
          custom={direction}
          variants={{
            enter: (d: number) => ({ y: d >= 0 ? "70%" : "-70%", opacity: 0 }),
            center: { y: "0%", opacity: 1 },
            exit: (d: number) => ({ y: d >= 0 ? "-70%" : "70%", opacity: 0 }),
          }}
          initial="enter"
          animate="center"
          exit="exit"
          transition={reduce ? QUICK : { duration: 0.6, ease: LUXE }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
