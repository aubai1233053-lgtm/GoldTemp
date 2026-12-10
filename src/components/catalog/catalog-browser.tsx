"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { BrandMark } from "@/components/brand/logo";
import { PieceCard } from "@/components/catalog/piece-card";
import { useI18n } from "@/components/providers";
import { pick } from "@/i18n/config";
import { normalizeSearch, plural } from "@/i18n/format";
import type { CollectionRef, PieceDTO } from "@/lib/types";
import { cn } from "@/lib/utils";

type CatalogBrowserProps = {
  pieces: PieceDTO[];
  collections: CollectionRef[];
};

const ALL = "all";

export function CatalogBrowser({ pieces, collections }: CatalogBrowserProps) {
  const { locale, t } = useI18n();
  const reduceMotion = useReducedMotion();
  const [active, setActive] = useState<string>(ALL);
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);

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

  return (
    <div>
      {/* Filter bar — large touch targets */}
      <div className="-mx-5 border-y border-line/70 px-5 sm:-mx-8 sm:px-8 lg:-mx-14 lg:px-14">
        <div className="flex min-h-[3.75rem] flex-col gap-3 py-3 lg:flex-row lg:items-center lg:justify-between lg:gap-6">
          <div
            role="group"
            aria-label={t.collections.filterLabel}
            className="no-scrollbar -mx-1 flex min-w-0 gap-1 overflow-x-auto px-1 lg:flex-1 lg:flex-wrap lg:overflow-visible"
          >
            {filters.map((f) => {
              const selected = active === f.slug;
              return (
                <button
                  key={f.slug}
                  type="button"
                  onClick={() => setActive(f.slug)}
                  aria-pressed={selected}
                  className={cn(
                    "relative min-h-11 shrink-0 px-4 py-3 text-[0.68rem] tracking-[0.2em] lg:px-3 lg:tracking-[0.16em] whitespace-nowrap uppercase transition-colors duration-500 [:lang(ar)_&]:text-sm [:lang(ar)_&]:tracking-normal",
                    selected ? "text-gold-light" : "text-ivory/60 hover:text-ivory",
                  )}
                >
                  {f.label}
                  <sup className="ms-1 text-[0.6rem] text-mist tabular-nums">{f.count}</sup>
                  {selected && !reduceMotion && (
                    <motion.span
                      layoutId="catalog-filter"
                      className="absolute inset-x-3 bottom-1 h-px bg-gold"
                      transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                    />
                  )}
                  {selected && reduceMotion && (
                    <span className="absolute inset-x-3 bottom-1 h-px bg-gold" />
                  )}
                </button>
              );
            })}
          </div>

          <label className="relative flex shrink-0 items-center lg:w-56">
            <span className="sr-only">{t.collections.searchLabel}</span>
            <Search className="pointer-events-none absolute size-4 text-gold start-0" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.collections.searchPlaceholder}
              className="field min-h-11 py-2.5 ps-7 pe-10 text-sm [&::-webkit-search-cancel-button]:hidden"
              enterKeyHint="search"
              autoComplete="off"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label={t.collections.clearSearch}
                className="absolute inline-flex size-9 items-center justify-center text-mist hover:text-ivory end-0"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            )}
          </label>
        </div>
      </div>

      <p
        className="mt-10 text-xs tracking-[0.2em] text-mist uppercase tabular-nums [:lang(ar)_&]:text-sm [:lang(ar)_&]:tracking-normal"
        aria-live="polite"
      >
        {plural(locale, results.length, t.collections.count)}
      </p>

      <AnimatePresence mode="wait" initial={false}>
        {results.length > 0 ? (
          <motion.div
            key={`${active}|${deferredQuery}`}
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: reduceMotion ? 0 : 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="mt-10 columns-1 gap-8 sm:columns-2 lg:columns-3 [&>*]:mb-16 [&>*]:break-inside-avoid"
          >
            {results.map((piece, i) => (
              <motion.div
                key={piece.id}
                initial={reduceMotion ? false : { opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: reduceMotion ? 0 : 0.4,
                  delay: reduceMotion ? 0 : Math.min(i, 5) * 0.04,
                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                <PieceCard piece={piece} locale={locale} referenceLabel={t.piece.reference} eager={i < 3} index={i} />
              </motion.div>
            ))}
          </motion.div>
        ) : (
          <motion.div
            key="empty"
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduceMotion ? undefined : { opacity: 0 }}
            className="flex min-h-[40vh] flex-col items-center justify-center py-28 text-center"
          >
            <span className="size-14">
              <BrandMark />
            </span>
            <h2 className="display mt-8 text-4xl text-ivory">
              {catalogEmpty ? t.collections.emptyCatalogTitle : t.collections.emptyTitle}
            </h2>
            <p className="mt-4 max-w-md text-mist">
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
  );
}
