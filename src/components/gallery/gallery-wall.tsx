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

/** Scroll drift per column (desktop) and per pair (phone), as a share of the distance scrolled. */
const DRIFT_COLUMNS = [0.035, 0.11, 0, 0.075] as const;
const DRIFT_PAIRS = [0, 0.05] as const;
const DESKTOP_QUERY = "(min-width: 64rem)";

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

/** Side by side on desktop (A|B|C|D), or the same column. */
const touchingDesktop = (a: number, b: number) => Math.abs(a - b) < 2;
/** …or also side by side on phones, where A+B and C+D stack into two columns. */
const touching = (a: number, b: number) => touchingDesktop(a, b) || Math.abs(a - b) === 2;
/** How much taller (in column widths) a column may be than the shortest to keep a piece's photos apart. */
const SPREAD_TOLERANCE = 1.6;

/**
 * Masonry: each photograph goes to the shortest column, except that photographs of the same piece are
 * kept out of neighbouring columns when another column is nearly as short (two near-identical shots
 * side by side read as a mistake). Deterministic, so server and client agree.
 */
function arrange(items: LightboxItem[]): Entry[][] {
  const columns: Entry[][] = Array.from({ length: COLUMNS }, () => []);
  const heights = new Array<number>(COLUMNS).fill(0);
  const placed: { key: string; column: number }[] = [];
  items.forEach((item, index) => {
    const ratio = frameRatio(item, index);
    const key = item.href ?? item.title ?? item.id;
    const order = Array.from({ length: COLUMNS }, (_, c) => c).sort((a, b) => heights[a] - heights[b] || a - b);
    const siblings = placed.slice(-3).filter((p) => p.key === key);
    const near = order.filter((c) => heights[c] - heights[order[0]] <= SPREAD_TOLERANCE);
    const target =
      near.find((c) => siblings.every((p) => !touching(c, p.column))) ??
      near.find((c) => siblings.every((p) => !touchingDesktop(c, p.column))) ??
      order[0];
    columns[target].push({ item, index, ratio });
    heights[target] += 1 / ratio + GAP_UNITS;
    placed.push({ key, column: target });
  });
  return columns;
}

/* --------------------------------------------------------------------------------------------------
 * One photograph
 * ------------------------------------------------------------------------------------------------ */

const WallItem = memo(function WallItem({
  entry,
  column,
  label,
  entrance,
  onOpen,
}: {
  entry: Entry;
  column: number;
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
    let anchor = 0;

    // Columns line up when the top of the wall reaches the upper fifth of the screen, then part ways.
    const update = () => {
      const d = scrollY.get() - anchor;
      const moving = !reduce;
      drift.columns.forEach((v, i) => v.set(moving && desktop.matches ? Math.round(-DRIFT_COLUMNS[i] * d * 10) / 10 : 0));
      drift.pairs.forEach((v, i) => v.set(moving && !desktop.matches ? Math.round(-DRIFT_PAIRS[i] * d * 10) / 10 : 0));
    };
    const measure = () => {
      anchor = wall.getBoundingClientRect().top + window.scrollY - window.innerHeight * 0.2;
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
                  {columns[c].map((entry) => (
                    <WallItem key={entry.item.id} entry={entry} column={c} label={label} entrance={entrance} onOpen={open} />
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
