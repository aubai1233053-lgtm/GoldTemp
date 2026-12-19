"use client";

import Link from "next/link";
import { inView } from "motion/react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { BrandMark } from "@/components/brand/logo";
import { ArchFrame, ArchImage } from "@/components/motion/arch";

/* ==========================================================================
   The Colonnade — the homepage collections as an arcade of tall pointed arches.
   Desktop (wide + hover): one row of arches (two rows above MAX_PER_ROW); the arch under the pointer
   or keyboard focus widens (flex-grow), lights up and gilds its outline — all CSS, see colonnade.css.
   Phones, tablets and touch screens: a horizontal scroll-snap row with a progress hint.
   ========================================================================== */

export type ColonnadeItem = {
  id: string;
  href: string;
  name: string;
  /** Localised piece count, e.g. "4 pieces". */
  count: string;
  /** ratio = width / height of the photo, for `sizes`. */
  cover: { url: string; alt: string; ratio: number } | null;
};

type ColonnadeArcadeProps = {
  items: ColonnadeItem[];
  exploreLabel: string;
  /** Label of the gold cursor's disc over an arch. */
  cursorLabel: string;
  /** "Swipe to explore" under the scroll row. */
  hintLabel: string;
};

/** Must match the arcade media query in colonnade.css. */
const ARCADE_QUERY = "(min-width: 64rem) and (hover: hover)";
/** Above this many arches the arcade becomes two balanced rows. */
const MAX_PER_ROW = 9;

function splitRows<T>(items: T[]): T[][] {
  if (items.length <= MAX_PER_ROW) return [items];
  const count = Math.ceil(items.length / MAX_PER_ROW);
  const per = Math.ceil(items.length / count);
  const rows: T[][] = [];
  for (let i = 0; i < items.length; i += per) rows.push(items.slice(i, i + per));
  return rows;
}

/** How much the hovered arch grows relative to the others: more arches, more contrast. */
function openFactor(n: number): number {
  return Math.min(3.4, Math.max(1.8, 0.35 * n + 0.6));
}

/**
 * The photo covers a tall arch, so the browser needs the image's width at the arch's HEIGHT
 * (landscape covers are cropped to a central slice). Desktop arch ≤ 42rem tall; tablet arch 40vw wide
 * at 5:7; phone arch 72vw wide at 5:7.
 */
function sizesFor(ratio: number): string {
  const r = Number.isFinite(ratio) && ratio > 0 ? ratio : 1.4;
  const desk = Math.round(Math.min(84, Math.max(28, 42 * r)));
  const tab = Math.round(Math.min(110, Math.max(40, 56 * r)));
  const phone = Math.round(Math.min(150, Math.max(72, 101 * r)));
  return `(min-width: 64rem) ${desk}rem, (min-width: 40rem) ${tab}vw, ${phone}vw`;
}

export function ColonnadeArcade({ items, exploreLabel, cursorLabel, hintLabel }: ColonnadeArcadeProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);

  // Reveal delays are read once, when each arch mounts. They never reach the DOM, so reading the
  // viewport in the initialiser cannot cause a hydration mismatch. Arcade: a left-to-right (start to
  // end) sequence; scroll row: only the first arches on screen are staggered, later ones open as they
  // are swiped into view.
  const [arcade] = useState(() => typeof window !== "undefined" && window.matchMedia(ARCADE_QUERY).matches);

  // The arches rise in sequence the first time the colonnade comes into view (CSS does the motion).
  // "armed" lowers them only once JavaScript runs, so without it nothing is ever displaced.
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    stage.setAttribute("data-armed", "");
    return inView(
      stage,
      () => {
        stage.setAttribute("data-in", "");
      },
      { amount: 0.2 },
    );
  }, []);

  // Scroll row: progress thumb (transform only) and whether there is anything to scroll at all.
  useEffect(() => {
    const scroller = scrollerRef.current;
    const hint = hintRef.current;
    if (!scroller || !hint) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const max = scroller.scrollWidth - scroller.clientWidth;
      const scrollable = max > 2 && getComputedStyle(scroller).overflowX !== "visible";
      hint.toggleAttribute("data-scrollable", scrollable);
      if (!scrollable) return;
      // scrollLeft is 0 → −max in RTL (Chromium, Firefox, Safari), 0 → max in LTR.
      const progress = Math.min(1, Math.abs(scroller.scrollLeft) / max);
      hint.style.setProperty("--col-f", (scroller.clientWidth / scroller.scrollWidth).toFixed(4));
      hint.style.setProperty("--col-p", progress.toFixed(4));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    scroller.addEventListener("scroll", schedule, { passive: true });
    const ro = new ResizeObserver(schedule);
    ro.observe(scroller);
    return () => {
      cancelAnimationFrame(frame);
      scroller.removeEventListener("scroll", schedule);
      ro.disconnect();
    };
  }, []);

  const rows = splitRows(items);
  let index = 0;

  return (
    <div ref={stageRef} className="colonnade-stage" data-rows={rows.length}>
      <div ref={scrollerRef} className="colonnade-scroller">
        {rows.map((row, r) => {
          const open = openFactor(row.length);
          const rowStyle = {
            "--col-n": row.length,
            "--col-open": open,
            // Share of the row the open arch takes: sizes its caption up front, so the text never reflows
            // while the arch widens.
            "--col-k": (open / (row.length - 1 + open)).toFixed(4),
          } as CSSProperties;
          return (
            <ul key={r} role="list" className="colonnade-row" style={rowStyle}>
              {row.map((item) => {
                const i = index++;
                const delay = arcade ? 0.12 + i * 0.08 : i < 3 ? 0.1 + i * 0.1 : 0.05;
                return (
                  <ColonnadeArch
                    key={item.id}
                    item={item}
                    index={i}
                    delay={delay}
                    exploreLabel={exploreLabel}
                    cursorLabel={cursorLabel}
                  />
                );
              })}
            </ul>
          );
        })}
      </div>

      <div ref={hintRef} className="colonnade-hint" aria-hidden="true">
        <span className="colonnade-track">
          <span className="colonnade-thumb" />
        </span>
        <span className="colonnade-hint-label">
          {hintLabel}
          <svg className="colonnade-hint-arrow" viewBox="0 0 24 12" focusable="false">
            <path d="M0 6h22M17 1l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1" />
          </svg>
        </span>
      </div>
    </div>
  );
}

function ColonnadeArch({
  item,
  index,
  delay,
  exploreLabel,
  cursorLabel,
}: {
  item: ColonnadeItem;
  index: number;
  delay: number;
  exploreLabel: string;
  cursorLabel: string;
}) {
  const overlay = (
    <>
      <span aria-hidden="true" className="colonnade-veil" />
      <span aria-hidden="true" className="colonnade-shade" />
      <span aria-hidden="true" className="colonnade-foot" />
      <span aria-hidden="true" className="colonnade-glow" />
      {/* Idle desktop label: the name set vertically, like the spine of a book. */}
      <span aria-hidden="true" className="colonnade-spine">
        <span className="colonnade-spine-name">{item.name}</span>
        <span className="colonnade-spine-count">{item.count}</span>
      </span>
      <div className="colonnade-caption">
        <span className="colonnade-count">{item.count}</span>
        <h3 className="colonnade-name display">{item.name}</h3>
        <span className="colonnade-explore">
          {exploreLabel}
          <span aria-hidden="true" className="colonnade-explore-line" />
        </span>
      </div>
    </>
  );

  return (
    <li className="colonnade-cell" style={{ "--i": index } as CSSProperties}>
      <Link href={item.href} className="colonnade-arch" data-cursor-label={cursorLabel}>
        <div className="colonnade-rise" data-reveal="">
          {item.cover ? (
            <ArchImage
              src={item.cover.url}
              alt={item.cover.alt}
              sizes={sizesFor(item.cover.ratio)}
              quality={80}
              className="colonnade-frame"
              windowClassName="colonnade-window"
              outlineClassName="colonnade-outline"
              delay={delay}
              amount={0.1}
            >
              {overlay}
            </ArchImage>
          ) : (
            <ArchFrame
              className="colonnade-frame"
              windowClassName="colonnade-window"
              outlineClassName="colonnade-outline"
              delay={delay}
              amount={0.1}
              overlay={overlay}
            >
              <span className="colonnade-mark">
                <BrandMark />
              </span>
            </ArchFrame>
          )}
          {/* Gilded line that draws from both feet to the apex when the arch opens. */}
          <span aria-hidden="true" className="colonnade-ring">
            <span className="colonnade-tip">
              <span className="colonnade-tip-light" />
            </span>
          </span>
          <span aria-hidden="true" className="colonnade-ring colonnade-bloom">
            <span className="colonnade-tip">
              <span className="colonnade-tip-light" />
            </span>
          </span>
          {/* Keyboard focus: a second arch line outside the first, like a mihrab niche. */}
          <span aria-hidden="true" className="colonnade-focus" />
          {/* Light spilling from the open arch onto the floor. */}
          <span aria-hidden="true" className="colonnade-floor" />
        </div>
      </Link>
    </li>
  );
}
