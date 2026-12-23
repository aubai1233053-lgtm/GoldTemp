"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useDeferredValue, useEffect, useId, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Heart, Search, X } from "lucide-react";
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


const savedKey = "khafaji.saved";
function loadSaved(): string[] {
  try {
    const ids = JSON.parse(localStorage.getItem(savedKey) ?? "[]");
    return Array.isArray(ids) ? ids.filter(id => typeof id === "string") : [];
  } catch { return []; }
}

const ALL = "all";
const LUXE = [0.22, 1, 0.36, 1] as const;

/** Cards glide to their new places; leaving cards sink and fade, arriving ones open their arch. */
const CARD_TRANSITION = {
  layout: { duration: 0.85, ease: LUXE },
  opacity: { duration: 0.45, ease: "linear" },
  scale: { duration: 0.85, ease: LUXE },
} as const;
const CARD_EXIT = { duration: 0.4, ease: [0.4, 0, 0.2, 1] } as const;
/**
 * After the visitor filters or searches, the first two rows of results (the ones in front of them: the
 * grid starts just under the filter bar) arrive at once instead of waiting to be scrolled into view; the
 * rest keep the scroll reveal.
 */
const ARRIVE_ROWS = 2;
/** How long a result must hold still (typing pauses) before light runs round the pieces in front. */
const GILD_SETTLE_MS = 240;

const DESKTOP = "(min-width: 64rem)";
function subscribeColumns(onChange: () => void) {
  const desktop = window.matchMedia(DESKTOP);
  desktop.addEventListener("change", onChange);
  return () => desktop.removeEventListener("change", onChange);
}
function readColumns() {
  return window.matchMedia(DESKTOP).matches ? 3 : 2;
}
function useWallColumns() {
  return useSyncExternalStore(subscribeColumns, readColumns, () => 3);
}
/** Reduced motion: no travel (MotionConfig drops transforms), only short fades. */
const QUICK = { duration: 0.2, ease: "linear" } as const;

export function CatalogBrowser({ pieces, collections }: CatalogBrowserProps) {
  const { locale, t } = useI18n();
  const reduce = useReducedMotion();
  const [active, setActive] = useState<string>(ALL);
  const [saved, setSaved] = useState<string[]>([]);
  const [savedOnly, setSavedOnly] = useState(false);
  useEffect(() => {
    const sync = () => setSaved(loadSaved());
    sync();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  function toggleSaved(id: string) {
    const next = saved.includes(id) ? saved.filter(value => value !== id) : [...saved, id];
    setSaved(next);
    try { localStorage.setItem(savedKey, JSON.stringify(next)); } catch { /* Session only. */ }
  }
  const [query, setQuery] = useState("");
  /** True once the visitor has filtered or searched (not when the URL restored a filter on load). */
  const [interacted, setInteracted] = useState(false);
  /**
   * Bumped when a shared link's filter is restored after hydration: the wall is rebuilt in its filtered
   * state, so the pieces open in place as on any first visit instead of gliding up from where they
   * hung in the full list (and the count does not roll from the full total).
   */
  const [epoch, setEpoch] = useState(0);
  const deferredQuery = useDeferredValue(query);
  const inputRef = useRef<HTMLInputElement>(null);
  const searchId = useId();
  const arriveCount = useWallColumns() * ARRIVE_ROWS;

  /** The filter and search on screen, as of the last commit (read by the restore below). */
  const shown = useRef({ active: ALL, query: "" });
  /**
   * The filter and search an address asked for, from the moment they are restored until they have
   * rendered. Until then the state still holds the previous values, and writing those to the address
   * bar would drop the link's parameters for a moment. A visitor's own filtering clears it (`touch`).
   */
  const arrival = useRef<{ active: string; query: string } | null>(null);
  const touch = () => {
    arrival.current = null;
    setInteracted(true);
  };

  // Restore filter/search from the URL (shareable links) after hydration, and again whenever a link
  // brings the catalogue a new address without remounting it (fresh props); then keep the URL in sync.
  // A layout effect: the restored wall replaces the default one in the same synchronous pass, before
  // paint, so the default wall's cards are taken down before their scroll tracking has started
  // (from a passive effect, Motion could try to start a parallax arch whose element had just left).
  useLayoutEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const c = params.get("collection");
    const next = {
      active: c && collections.some((col) => col.slug === c) ? c : ALL,
      query: params.get("q") ?? "",
    };
    const now = shown.current;
    if (next.active === now.active && next.query.trim() === now.query.trim()) return;
    arrival.current = next;
    setActive(next.active);
    setQuery(next.query);
    setInteracted(false); // a new address opens like a first visit: the pieces reveal, nothing "arrives"
    setEpoch((e) => e + 1);
  }, [collections]);

  useEffect(() => {
    shown.current = { active, query };
    const pending = arrival.current;
    if (pending) {
      if (active !== pending.active || query !== pending.query) return;
      arrival.current = null;
    }
    // While the deferred search still lags the field, wait for it: it lands a render later.
    if (query !== deferredQuery) return;
    const current = new URLSearchParams(window.location.search);
    const params = new URLSearchParams(current);
    if (active === ALL) params.delete("collection");
    else params.set("collection", active);
    if (deferredQuery.trim()) params.set("q", deferredQuery.trim());
    else params.delete("q");
    const qs = params.toString();
    // Already what the address bar says (as on arrival by a shared link): leave it exactly as written.
    if (qs === current.toString()) return;
    const { pathname, hash } = window.location;
    window.history.replaceState(null, "", `${pathname}${qs ? `?${qs}` : ""}${hash}`);
  }, [active, query, deferredQuery]);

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
      .filter(({ piece }) => !savedOnly || saved.includes(piece.id))
      .filter(({ piece }) => active === ALL || piece.collection?.slug === active)
      .filter(({ haystack }) => !q || q.split(" ").every((word) => haystack.includes(word)))
      .map(({ piece }) => piece);
  }, [index, active, deferredQuery, savedOnly, saved]);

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
  const filtered = savedOnly || active !== ALL || deferredQuery.trim().length > 0;

  /*
   * Once a new result holds still (not on every keystroke while typing), one band of light runs round
   * the pieces in front — each settled result is a new round, so every piece there catches the light
   * once, whether it just arrived or glided to a new place.
   */
  const resultKey = results.map((p) => p.id).join(",");
  const [settled, setSettled] = useState<{ round: number; key: string } | null>(null);
  useEffect(() => {
    // Every keystroke restarts the wait; nothing runs while the deferred result still lags the field.
    if (!interacted || query !== deferredQuery) return;
    const id = window.setTimeout(() => setSettled((s) => ({ round: (s?.round ?? 0) + 1, key: resultKey })), GILD_SETTLE_MS);
    return () => window.clearTimeout(id);
  }, [interacted, resultKey, query, deferredQuery]);
  const gildRound = settled && settled.key === resultKey ? settled.round : undefined;

  const reset = () => {
    touch();
    setSavedOnly(false);
    setActive(ALL);
    setQuery("");
  };

  const choose = (slug: string, chip: HTMLElement) => {
    touch();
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
    touch();
    setQuery("");
    inputRef.current?.focus();
  };

  return (
    <div>
      {/* Filter bar — large touch targets */}
      <div className="catalog-sticky -mx-5 border-y border-line/70 px-5 sm:-mx-8 sm:px-8 lg:-mx-14 lg:px-14">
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
                    transition={{
                      type: "spring",
                      stiffness: 380,
                      damping: 34,
                      mass: 0.9,
                    }}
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

      <div className="catalog-tools">
        <div className="catalog-summary">
          <ResultCount key={epoch} locale={locale} n={results.length} label={plural(locale, results.length, t.collections.count)} />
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

        <button type="button" className="saved-filter" aria-pressed={savedOnly}
          aria-label={t.collections.saved} title={t.collections.saved}
          onClick={() => { touch(); setSavedOnly(!savedOnly); }}>
          <Heart size={19} fill={savedOnly ? "currentColor" : "none"} />
          {pieces.filter(piece => saved.includes(piece.id)).length}
        </button>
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
            onChange={(e) => {
              touch();
              setQuery(e.target.value);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape" && query) {
                e.preventDefault();
                touch();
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

      <div className="catalog-wall mt-6 sm:mt-10">
        <div key={epoch} className="catalog-grid catalog-grid--aligned">
          <AnimatePresence mode="popLayout" initial={false}>
            {results.map((piece, i) => {
              const arrive = interacted && i < arriveCount;
              return (
                <motion.div
                  key={piece.id}
                  layout="position"
                  initial={{ opacity: 0, scale: 0.96 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.94, transition: reduce ? QUICK : CARD_EXIT }}
                  transition={reduce ? QUICK : CARD_TRANSITION}
                >
                  <PieceCard
                    sizes="(min-width: 1024px) 30vw, 46vw"
                    piece={piece}
                    locale={locale}
                    referenceLabel={t.piece.reference}
                    viewLabel={t.ui.view}
                    eager={i < 3}
                    index={i}
                    entrance={arrive ? "arrive" : "reveal"}
                    gild={arrive ? gildRound : undefined}
                  />
                  <button type="button" className="save-piece" aria-pressed={saved.includes(piece.id)}
                    aria-label={t.collections.save + " " + pick(locale, piece.titleAr, piece.titleEn)}
                    onClick={() => toggleSaved(piece.id)}>
                    <Heart size={18} strokeWidth={1.5} fill={saved.includes(piece.id) ? "currentColor" : "none"} />
                  </button>
                </motion.div>
              );
            })}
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
                {catalogEmpty ? t.collections.emptyCatalogTitle : savedOnly ? t.collections.noSaved : t.collections.emptyTitle}
              </h2>
              <p className="mt-5 max-w-md text-mist [:lang(ar)_&]:mt-7 [:lang(ar)_&]:text-[1.0625rem] [:lang(ar)_&]:leading-[1.9]">
                {catalogEmpty ? t.collections.emptyCatalogText : savedOnly ? t.collections.savedHint : t.collections.emptyText}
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
 * when it shrinks). Screen readers get the plain sentence as the results' heading, a polite live region.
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
      {/* The results' heading for screen-reader navigation (h1 page title → h2 "26 pieces" → h3 cards),
          and a polite live region announcing the new count as the visitor filters. */}
      <h2 className="sr-only" aria-live="polite">
        {label}
      </h2>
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
