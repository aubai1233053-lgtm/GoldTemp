"use client";

import { motion, motionValue, useReducedMotionConfig, useScroll, type MotionValue } from "motion/react";
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArchImage } from "@/components/motion/arch";
import { useEntranceKey } from "@/components/piece/piece-motion";
import { useI18n } from "@/components/providers";
import { Lightbox, type LightboxItem } from "./lightbox";

/* --------------------------------------------------------------------------------------------------
 * Layout
 * Four columns from 64rem, in two pairs. Below that each pair stacks into one column (A over B, C
 * over D), so phones and tablets get two columns from the same markup: no client measuring, no shift
 * after hydration, and the order (down each column) is the same as before with CSS columns.
 * ------------------------------------------------------------------------------------------------ */

const COLUMNS = 4;
/** Vertical gap between arches, in units of the column width (for balancing only). */
const GAP_UNITS = 0.1;

/**
 * Scroll drift per column (desktop) and per pair (phone): how much faster than the page each one
 * travels as the wall starts to scroll, as a share of the distance scrolled.
 */
const DRIFT_COLUMNS = [0.05, 0.15, 0, 0.1] as const;
const DRIFT_PAIRS = [0, 0.07] as const;
const DESKTOP_QUERY = "(min-width: 64rem)";

/**
 * Offset of one drifting column at progress p (0 when the wall comes into view, or at the very top of
 * the page when it is already on the first screen, so the server layout is the starting frame; 1 when
 * its bottom reaches the bottom of the screen) over a scroll range of `range` px.
 * The columns part ways and come back together: a half sine whose starting pace is `drift`, plus a
 * slow descent of `slack` (how much shorter this column is than the tallest), so every column ends
 * level with the bottom of the wall instead of leaving a ragged void above the footer.
 */
function driftAt(p: number, drift: number, range: number, slack: number): number {
  const part = (drift * range) / Math.PI;
  return Math.round((slack * p - part * Math.sin(Math.PI * p)) * 10) / 10;
}

/**
 * Width / height of an item's arch. Portrait photographs keep their own proportions (within reason);
 * landscape ones are cropped to a portrait arch (a wide arch turns into a dome), in a gentle rhythm of
 * heights so the wall breathes. The viewer always shows the whole photograph.
 */
function frameRatio(item: LightboxItem, index: number): number {
  const r = item.width && item.height ? item.width / item.height : 1;
  if (r < 0.95) return Math.min(0.86, Math.max(0.66, r));
  const rhythm = [0.84, 0.76, 0.9, 0.8, 0.72];
  return rhythm[index % rhythm.length];
}

type Entry = { item: LightboxItem; index: number; ratio: number };

/**
 * Masonry, in rounds: first one photograph of every piece, then every piece's second photograph, and so
 * on, each going to the shortest column. Two shots of the same piece (often near-identical) then land a
 * whole round apart — several rows down — instead of in the same row or side by side, and the first
 * screen shows as many different pieces as it can. Deterministic, so server and client agree. Each
 * entry keeps its index in `items`, so the viewer still walks the photographs piece by piece.
 */
function arrange(items: LightboxItem[]): Entry[][] {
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

  const columns: Entry[][] = Array.from({ length: COLUMNS }, () => []);
  const heights = new Array<number>(COLUMNS).fill(0);
  order.forEach((index, position) => {
    const item = items[index];
    const ratio = frameRatio(item, position);
    let target = 0;
    for (let c = 1; c < COLUMNS; c++) if (heights[c] < heights[target] - 1e-6) target = c;
    columns[target].push({ item, index, ratio });
    heights[target] += 1 / ratio + GAP_UNITS;
  });
  return columns;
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
  /** Top of its column: on the first screen, so it loads at once (it is the page's largest paint). */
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

/* --------------------------------------------------------------------------------------------------
 * The wall
 * ------------------------------------------------------------------------------------------------ */

/**
 * The living wall: every photograph in a pointed arch whose gold line draws as it comes into view,
 * the columns drifting at different speeds as the page scrolls (two gentle columns on phones). Any
 * photograph opens the fullscreen viewer.
 */
export function GalleryWall({ items }: { items: LightboxItem[] }) {
  const { t } = useI18n();
  const [index, setIndex] = useState<number | null>(null);
  const wallRef = useRef<HTMLDivElement>(null);
  const columns = useMemo(() => arrange(items), [items]);
  const open = useCallback((i: number) => setIndex(i), []);
  const reduce = useReducedMotionConfig();
  const entrance = useEntranceKey();
  const { scrollY } = useScroll();

  // One motion value per column and per pair. Both start (and stay, under reduced motion) at 0, which
  // is also the server layout.
  const [drift] = useState(() => ({
    columns: DRIFT_COLUMNS.map(() => motionValue(0)),
    pairs: DRIFT_PAIRS.map(() => motionValue(0)),
  }));

  useEffect(() => {
    const wall = wallRef.current;
    if (!wall) return;
    const desktop = window.matchMedia(DESKTOP_QUERY);
    let start = 0;
    let range = 0;
    let slackColumns: number[] = [];
    let slackPairs: number[] = [];

    const update = () => {
      const moving = !reduce && range > 0;
      const p = moving ? Math.min(1, Math.max(0, (scrollY.get() - start) / range)) : 0;
      const wide = desktop.matches;
      drift.columns.forEach((v, i) => v.set(moving && wide ? driftAt(p, DRIFT_COLUMNS[i], range, slackColumns[i] ?? 0) : 0));
      drift.pairs.forEach((v, i) => v.set(moving && !wide ? driftAt(p, DRIFT_PAIRS[i], range, slackPairs[i] ?? 0) : 0));
    };
    // Layout sizes only (offsetHeight ignores the drift transforms), so measuring never feeds back.
    const measure = () => {
      const height = wall.offsetHeight;
      const top = wall.getBoundingClientRect().top + window.scrollY;
      const vh = window.innerHeight;
      start = Math.max(0, top - vh);
      range = Math.max(0, top + height - vh - start);
      slackPairs = Array.from(wall.querySelectorAll<HTMLElement>(":scope > .gw-group"), (g) => Math.max(0, height - g.offsetHeight));
      slackColumns = Array.from(wall.querySelectorAll<HTMLElement>(".gw-col"), (c) => {
        const pad = c.parentElement ? parseFloat(getComputedStyle(c.parentElement).paddingTop) || 0 : 0;
        return Math.max(0, height - pad - c.offsetHeight);
      });
      update();
    };

    measure();
    const unsubscribe = scrollY.on("change", update);
    const ro = new ResizeObserver(measure);
    ro.observe(wall);
    ro.observe(document.body);
    desktop.addEventListener("change", measure);
    window.addEventListener("resize", measure);
    return () => {
      unsubscribe();
      ro.disconnect();
      desktop.removeEventListener("change", measure);
      window.removeEventListener("resize", measure);
    };
  }, [drift, reduce, scrollY]);

  const label = t.piece.viewFullscreen;

  return (
    <>
      <div ref={wallRef} role="list" className="gw">
        {[0, 1].map((pair) => (
          <Drifting key={pair} className="gw-group" y={drift.pairs[pair]}>
            {[0, 1].map((k) => {
              const c = pair * 2 + k;
              return (
                <Drifting key={c} className="gw-col" y={drift.columns[c]}>
                  {columns[c].map((entry, row) => (
                    <WallItem key={entry.item.id} entry={entry} column={c} first={row === 0} label={label} entrance={entrance} onOpen={open} />
                  ))}
                </Drifting>
              );
            })}
          </Drifting>
        ))}
      </div>
      <Lightbox items={items} index={index} onIndexChange={setIndex} onClose={() => setIndex(null)} />
    </>
  );
}

function Drifting({ className, y, children }: { className: string; y: MotionValue<number>; children: React.ReactNode }) {
  return (
    <motion.div className={className} style={{ y }}>
      {children}
    </motion.div>
  );
}
