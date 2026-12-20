"use client";

import { useReducedMotionConfig } from "motion/react";
import Link from "next/link";
import { memo, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { ArrowRight } from "lucide-react";
import { ArchImage } from "@/components/motion/arch";
import { SplitReveal } from "@/components/motion/split-reveal";
import { useEntranceKey } from "@/components/piece/piece-motion";
import { useI18n } from "@/components/providers";
import { Eyebrow } from "@/components/ui/typography";
import { Lightbox, type LightboxItem } from "./lightbox";

/* --------------------------------------------------------------------------------------------------
 * Layout: an exhibition, not a grid
 * The wall is hung in rooms: a band of drifting columns, then one photograph given a niche of its own
 * (twice the width, a lamp above it and its label beside it), then the next band, the feature on the
 * other side. Each band has four columns from 64rem, in two pairs; below that each pair stacks into one
 * column (A over B, C over D), so phones and tablets get two columns from the same markup: no client
 * measuring, no shift after hydration.
 * ------------------------------------------------------------------------------------------------ */

const COLUMNS = 4;
/** Vertical gap between arches, in units of the column width (desktop; for balancing only). */
const GAP_UNITS = 0.12;
/** Where each column starts (desktop padding of the second column in a pair, and of the second pair), in column widths. */
const COLUMN_OFFSETS = [0, 0.26, 0.1, 0.36] as const;
/** Columns from the highest start to the lowest. */
const COLUMN_ORDER = [0, 2, 1, 3] as const;
/** One feature for about this many photographs; none below MIN_FEATURE_ITEMS. */
const FEATURE_EVERY = 12;
const MIN_FEATURE_ITEMS = 16;
/** The last arch of a column may stretch or shrink within these ratios so that its band ends level. */
const LEVEL_MIN_RATIO = 0.6;
const LEVEL_MAX_RATIO = 0.95;

/**
 * Scroll drift per column (desktop) and per pair (phone): how much faster than the page each one
 * travels as its band starts to scroll, as a share of the distance scrolled.
 */
const DRIFT_COLUMNS = [0.05, 0.15, 0, 0.1] as const;
const DRIFT_PAIRS = [0, 0.07] as const;
const DESKTOP_QUERY = "(min-width: 64rem)";

/**
 * Offset of one drifting column at progress p (0 when its band comes into view, or at the very top of
 * the page when it is already on the first screen, so the server layout is the starting frame; 1 when
 * the band's bottom reaches the bottom of the screen) over a scroll range of `range` px.
 * The columns part ways and come back together: a half sine whose starting pace is `drift`, plus a
 * slow descent of `slack` (how much shorter this column is than the tallest), so every column ends
 * level with the bottom of its band.
 */
function driftAt(p: number, drift: number, range: number, slack: number): number {
  const part = (drift * range) / Math.PI;
  return Math.round((slack * p - part * Math.sin(Math.PI * p)) * 2) / 2;
}

function naturalRatio(item: LightboxItem): number {
  return item.width && item.height ? item.width / item.height : 1;
}

/**
 * Width / height of an item's arch. Portrait photographs keep their own proportions (within reason);
 * landscape ones are cropped to a portrait arch (a wide arch turns into a dome), in a gentle rhythm of
 * heights so the wall breathes. The viewer always shows the whole photograph.
 */
function frameRatio(item: LightboxItem, index: number): number {
  const r = naturalRatio(item);
  if (r < 0.95) return Math.min(0.86, Math.max(0.66, r));
  const rhythm = [0.84, 0.76, 0.9, 0.8, 0.72];
  return rhythm[index % rhythm.length];
}

type Entry = { item: LightboxItem; index: number; ratio: number };
type Band = { kind: "band"; key: string; columns: Entry[][] };
type Feature = { kind: "feature"; key: string; entry: Entry; side: "start" | "end" };
type Segment = Band | Feature;

/**
 * Masonry, in rounds: first one photograph of every piece, then every piece's second photograph, and so
 * on. Two shots of the same piece (often near-identical) then land a whole round apart instead of side
 * by side, and the first screen shows as many different pieces as it can.
 */
function roundsOrder(items: LightboxItem[]): number[] {
  const pieces = new Map<string, number[]>();
  items.forEach((item, index) => {
    const key = item.href ?? item.title ?? item.id;
    const list = pieces.get(key);
    if (list) list.push(index);
    else pieces.set(key, [index]);
  });
  const order: number[] = [];
  const rounds = Math.max(0, ...Array.from(pieces.values(), (list) => list.length));
  for (let round = 0; round < rounds; round++) {
    for (const list of pieces.values()) if (round < list.length) order.push(list[round]);
  }
  return order;
}

/**
 * One band: each photograph goes to the shortest column; then every column's arches are scaled a little
 * taller or shorter (a crop, never the photograph itself, each within LEVEL_MIN/MAX_RATIO) so that the
 * band ends level: the next room starts on a clean line instead of a ragged edge.
 */
function hangBand(items: LightboxItem[], order: number[], from: number): Entry[][] {
  const columns: Entry[][] = Array.from({ length: COLUMNS }, () => []);
  const heights: number[] = [...COLUMN_OFFSETS];
  // As many arches in every column, give or take one; the extra ones go to the columns that start highest.
  const capacity = new Array<number>(COLUMNS).fill(Math.floor(order.length / COLUMNS));
  COLUMN_ORDER.slice(0, order.length % COLUMNS).forEach((c) => capacity[c]++);
  order.forEach((index, i) => {
    const item = items[index];
    const ratio = frameRatio(item, from + i);
    let target = -1;
    for (let c = 0; c < COLUMNS; c++) {
      if (columns[c].length >= capacity[c]) continue;
      if (target < 0 || heights[c] < heights[target] - 1e-6) target = c;
    }
    if (columns[target].length > 0) heights[target] += GAP_UNITS;
    columns[target].push({ item, index, ratio });
    heights[target] += 1 / ratio;
  });
  level(columns, heights);
  return columns;
}

/** Scales each column's arch heights toward one common bottom line (see hangBand). */
function level(columns: Entry[][], heights: number[]) {
  const minH = 1 / LEVEL_MAX_RATIO;
  const maxH = 1 / LEVEL_MIN_RATIO;
  const filled = columns.map((column, c) => ({ column, c })).filter(({ column }) => column.length > 0);
  if (filled.length < 2) return;
  const fixed = filled.map(({ column, c }) => COLUMN_OFFSETS[c] + (column.length - 1) * GAP_UNITS);
  const lo = Math.max(...filled.map(({ column }, k) => fixed[k] + column.length * minH));
  const hi = Math.min(...filled.map(({ column }, k) => fixed[k] + column.length * maxH));
  const mean = filled.reduce((sum, { c }) => sum + heights[c], 0) / filled.length;
  const line = lo <= hi ? Math.min(hi, Math.max(lo, mean)) : (lo + hi) / 2;
  filled.forEach(({ column }, k) => {
    const target = line - fixed[k];
    const h = column.map((entry) => 1 / entry.ratio);
    const pinned = h.map(() => false);
    // Scale the free arches together; any that hit a bound stay there and the rest share the remainder.
    for (let pass = 0; pass < 4; pass++) {
      const pinnedSum = h.reduce((sum, v, i) => sum + (pinned[i] ? v : 0), 0);
      const freeSum = h.reduce((sum, v, i) => sum + (pinned[i] ? 0 : v), 0);
      if (freeSum <= 0) break;
      const scale = (target - pinnedSum) / freeSum;
      let clamped = false;
      h.forEach((v, i) => {
        if (pinned[i]) return;
        const next = v * scale;
        h[i] = Math.min(maxH, Math.max(minH, next));
        if (h[i] !== next) {
          pinned[i] = true;
          clamped = true;
        }
      });
      if (!clamped) break;
    }
    column.forEach((entry, i) => (entry.ratio = Math.round((1 / h[i]) * 1000) / 1000));
  });
}

/**
 * The hang: bands of masonry with a feature between them. A feature is a photograph that stands well
 * in a tall niche (portrait or nearly square, so the crop keeps the piece), taken from about where it
 * falls in the rounds order. Deterministic, so server and client agree. Every entry keeps its index in
 * `items`, so the viewer still walks the photographs piece by piece.
 */
function plan(items: LightboxItem[]): Segment[] {
  const order = roundsOrder(items);
  const n = order.length;
  const featureCount = n >= MIN_FEATURE_ITEMS ? Math.floor((n - 4) / FEATURE_EVERY) : 0;

  const features: number[] = [];
  for (let k = 1; k <= featureCount; k++) {
    const target = Math.round((k * n) / (featureCount + 1));
    let pick = -1;
    for (let pos = target; pos < Math.min(n, target + 8) && pick < 0; pos++) {
      const index = order[pos];
      if (!features.includes(index) && naturalRatio(items[index]) <= 1.1) pick = index;
    }
    if (pick < 0) pick = order.slice(target).find((index) => !features.includes(index)) ?? -1;
    if (pick >= 0) features.push(pick);
  }

  const rest = order.filter((index) => !features.includes(index));
  const bands = features.length + 1;
  const segments: Segment[] = [];
  let from = 0;
  for (let b = 0; b < bands; b++) {
    const size = Math.floor(rest.length / bands) + (b < rest.length % bands ? 1 : 0);
    const slice = rest.slice(from, from + size);
    segments.push({ kind: "band", key: `band-${b}`, columns: hangBand(items, slice, from) });
    from += size;
    const feature = features[b];
    if (feature !== undefined) {
      const item = items[feature];
      const ratio = Math.min(0.86, Math.max(0.74, naturalRatio(item)));
      segments.push({ kind: "feature", key: item.id, entry: { item, index: feature, ratio }, side: b % 2 === 0 ? "start" : "end" });
    }
  }
  return segments;
}

/* --------------------------------------------------------------------------------------------------
 * One photograph
 * ------------------------------------------------------------------------------------------------ */

const WallItem = memo(function WallItem({
  entry,
  column,
  first,
  label,
  entrance,
  onOpen,
}: {
  entry: Entry;
  column: number;
  /** Top of its column in the first band: on the first screen, so it loads at once (largest paint). */
  first: boolean;
  label: string;
  /** Remounts the arch once the intro loader opens, so the first rows unveil in front of the visitor. */
  entrance: string;
  onOpen: (index: number) => void;
}) {
  const { item, index, ratio } = entry;
  return (
    <div role="listitem">
      <button
        type="button"
        onClick={() => onOpen(index)}
        className="gw-item group"
        aria-label={`${label}: ${item.title ?? item.alt}`}
        data-cursor="view"
      >
        <ArchImage
          key={entrance}
          src={item.src}
          alt={item.alt}
          ratio={ratio}
          sizes="(min-width: 1536px) 22vw, (min-width: 1024px) 23vw, 48vw"
          quality={75}
          loading={first ? "eager" : undefined}
          // Columns 0 and 2 head the first screen on every width (below 64rem, 1 and 3 sit under them).
          fetchPriority={first && column % 2 === 0 ? "high" : undefined}
          gap={7}
          reveal="view"
          amount={0.12}
          // The plain draw and unveil: the molten tip and gleam are kept for the feature niches, where
          // they read; on a wall of small arches they are a repaint per arch per frame few would see.
          gild={false}
          delay={(column % 2) * 0.12 + (column > 1 ? 0.06 : 0)}
          className="gw-arch arch-hover-zoom w-full"
        >
          {(item.title || item.subtitle) && (
            <span aria-hidden="true" className="gw-caption">
              {item.subtitle && <span className="gw-caption-sub">{item.subtitle}</span>}
              {item.title && <span className="gw-caption-title">{item.title}</span>}
            </span>
          )}
        </ArchImage>
      </button>
    </div>
  );
});

/**
 * A feature: one photograph in a niche twice the width of the wall's, a lamp pooled above it, and its
 * label beside it like a museum wall text — collection, the piece's name rising word by word, the
 * photograph's caption, and the way to the piece.
 */
const FeatureItem = memo(function FeatureItem({
  feature,
  label,
  viewPiece,
  onOpen,
}: {
  feature: Feature;
  label: string;
  viewPiece: string;
  onOpen: (index: number) => void;
}) {
  const { item, index, ratio } = feature.entry;
  const name = item.title ?? item.alt;
  return (
    <div role="listitem" className="gw-feature" data-side={feature.side}>
      <button
        type="button"
        onClick={() => onOpen(index)}
        className="gw-item gw-feature-item group"
        style={{ "--gw-r": ratio } as CSSProperties}
        aria-label={`${label}: ${name}`}
        data-cursor="view"
      >
        <span aria-hidden="true" className="gw-feature-halo" />
        <ArchImage
          src={item.src}
          alt={item.alt}
          ratio={ratio}
          sizes="(min-width: 1024px) 46vw, (min-width: 640px) 52vw, 94vw"
          quality={82}
          gap={11}
          reveal="view"
          amount={0.2}
          className="gw-arch gw-feature-arch arch-hover-zoom w-full"
        />
      </button>
      <div className="gw-feature-label">
        {item.subtitle && <Eyebrow>{item.subtitle}</Eyebrow>}
        {item.title && <SplitReveal as="p" text={item.title} delay={0.35} stagger={0.08} className="gw-feature-title display" />}
        {item.caption && <p className="gw-feature-caption">{item.caption}</p>}
        {item.href && (
          <Link href={item.href} className="gw-feature-link link-line" aria-label={`${viewPiece}: ${name}`}>
            {viewPiece}
            <ArrowRight className="size-4 rtl:-scale-x-100" strokeWidth={1.4} aria-hidden="true" />
          </Link>
        )}
      </div>
    </div>
  );
});

/* --------------------------------------------------------------------------------------------------
 * The wall
 * ------------------------------------------------------------------------------------------------ */

type BandState = {
  start: number;
  range: number;
  columns: HTMLElement[];
  pairs: HTMLElement[];
  slackColumns: number[];
  slackPairs: number[];
  /** Last progress drawn, and last transform written per element (columns, then pairs): unchanged values are never rewritten. */
  p: number;
  written: string[];
};

/**
 * The living wall: every photograph in a pointed arch whose gold line draws as it comes into view, the
 * columns of each band drifting at different speeds as the page scrolls (two gentle columns on phones),
 * a feature niche between the bands. Any photograph opens the fullscreen viewer.
 */
export function GalleryWall({ items }: { items: LightboxItem[] }) {
  const { t } = useI18n();
  const [index, setIndex] = useState<number | null>(null);
  const wallRef = useRef<HTMLDivElement>(null);
  const segments = useMemo(() => plan(items), [items]);
  const open = useCallback((i: number) => setIndex(i), []);
  const reduce = useReducedMotionConfig();
  const entrance = useEntranceKey();

  useEffect(() => {
    const wall = wallRef.current;
    if (!wall) return;
    const desktop = window.matchMedia(DESKTOP_QUERY);
    let bands: BandState[] = [];
    let wide = desktop.matches;
    let idle: ReturnType<typeof setTimeout> | undefined;

    // One transform per column (or pair) of a band that is on its way through the screen, and only
    // when the rounded offset changed; the columns are their own compositor layers (.gw[data-drift]),
    // so a drift is a move, never a repaint of the arches inside.
    const write = (band: BandState, slot: number, el: HTMLElement, moving: boolean, y: number) => {
      const value = moving ? `translate3d(0, ${y}px, 0)` : "";
      if (band.written[slot] === value) return;
      band.written[slot] = value;
      el.style.transform = value;
    };
    const draw = () => {
      const y = window.scrollY;
      for (const band of bands) {
        const p = band.range > 0 ? Math.min(1, Math.max(0, (y - band.start) / band.range)) : 0;
        if (p === band.p) continue;
        band.p = p;
        band.columns.forEach((el, i) => write(band, i, el, wide, wide ? driftAt(p, DRIFT_COLUMNS[i] ?? 0, band.range, band.slackColumns[i] ?? 0) : 0));
        band.pairs.forEach((el, i) => write(band, COLUMNS + i, el, !wide, wide ? 0 : driftAt(p, DRIFT_PAIRS[i] ?? 0, band.range, band.slackPairs[i] ?? 0)));
      }
    };

    // While the page scrolls, the wall ignores the pointer: arches sliding under a resting mouse would
    // otherwise restart hover zooms, captions and the dimming of the wall on every frame.
    // draw() first: it reads scrollY while the layout is still clean (scroll events run before this
    // frame's writes); flipping the attribute before it would force a style pass on every call.
    const onScroll = () => {
      draw();
      if (idle === undefined) wall.setAttribute("data-scrolling", "");
      else clearTimeout(idle);
      idle = setTimeout(() => {
        idle = undefined;
        wall.removeAttribute("data-scrolling");
      }, 160);
    };

    // Layout sizes only (offsetHeight ignores the drift transforms), so measuring never feeds back.
    const measure = () => {
      wide = desktop.matches;
      const vh = window.innerHeight;
      bands = Array.from(wall.querySelectorAll<HTMLElement>(":scope > .gw-band"), (el) => {
        const height = el.offsetHeight;
        const top = el.getBoundingClientRect().top + window.scrollY;
        const start = Math.max(0, top - vh);
        const pairs = Array.from(el.querySelectorAll<HTMLElement>(":scope > .gw-group"));
        const columns = Array.from(el.querySelectorAll<HTMLElement>(".gw-col"));
        return {
          start,
          range: Math.max(0, top + height - vh - start),
          columns,
          pairs,
          slackPairs: pairs.map((g) => Math.max(0, height - g.offsetHeight)),
          slackColumns: columns.map((c) => {
            const pad = c.parentElement ? parseFloat(getComputedStyle(c.parentElement).paddingTop) || 0 : 0;
            return Math.max(0, height - pad - c.offsetHeight);
          }),
          p: Number.NaN,
          written: [],
        };
      });
      draw();
    };

    if (reduce) {
      wall.querySelectorAll<HTMLElement>(".gw-col, .gw-group").forEach((el) => (el.style.transform = ""));
      return;
    }

    wall.setAttribute("data-drift", "");
    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    const ro = new ResizeObserver(measure);
    ro.observe(wall);
    ro.observe(document.body);
    desktop.addEventListener("change", measure);
    window.addEventListener("resize", measure);
    return () => {
      clearTimeout(idle);
      window.removeEventListener("scroll", onScroll);
      ro.disconnect();
      desktop.removeEventListener("change", measure);
      window.removeEventListener("resize", measure);
      wall.removeAttribute("data-drift");
      wall.removeAttribute("data-scrolling");
      wall.querySelectorAll<HTMLElement>(".gw-col, .gw-group").forEach((el) => (el.style.transform = ""));
    };
  }, [reduce, segments]);

  const label = t.piece.viewFullscreen;

  return (
    <>
      <div ref={wallRef} role="list" className="gw">
        {segments.map((segment) => {
          if (segment.kind === "feature") {
            return <FeatureItem key={segment.key} feature={segment} label={label} viewPiece={t.lightbox.viewPiece} onOpen={open} />;
          }
          const isFirst = segment.key === "band-0";
          return (
            <div key={segment.key} className="gw-band">
              {[0, 1].map((pair) => (
                <div key={pair} className="gw-group">
                  {[0, 1].map((k) => {
                    const c = pair * 2 + k;
                    return (
                      <div key={c} className="gw-col">
                        {segment.columns[c].map((entry, row) => (
                          <WallItem
                            key={entry.item.id}
                            entry={entry}
                            column={c}
                            first={isFirst && row === 0}
                            label={label}
                            entrance={entrance}
                            onOpen={open}
                          />
                        ))}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          );
        })}
      </div>
      <Lightbox items={items} index={index} onIndexChange={setIndex} onClose={() => setIndex(null)} />
    </>
  );
}
