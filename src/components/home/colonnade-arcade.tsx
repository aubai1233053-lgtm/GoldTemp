"use client";

import Link from "next/link";
import { inView } from "motion/react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { BrandMark } from "@/components/brand/logo";
import { ArchFrame, ArchImage, archMaskPath } from "@/components/motion/arch";

/* ==========================================================================
   The Colonnade — the homepage collections as an arcade of tall pointed arches.
   Desktop (wide + hover): one row of arches (two rows above MAX_PER_ROW); the arch under the pointer
   or keyboard focus widens (flex-grow), lights up and gilds its outline — all CSS, see colonnade.css.
   Phones, tablets and touch screens: a horizontal scroll-snap row with a progress hint. The arch that
   settles at the start of the row is "lit" (data-lit): its gilded line climbs to the apex, its photo
   brightens and the others step back — the touch counterpart of hovering. Photos drift inside their
   arches while the row is swiped (--col-drift).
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
 * The site's pointed arch as a CSS mask image, built from the same geometry as `.arch-mask`
 * (archMaskPath), for the gilded ring and the focus line (colonnade.css: --col-arch). Pure maths, so the
 * server and the client produce the same string.
 */
const ARCH_MASK = `url("data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 1000' width='100' height='1000'><path d='${archMaskPath("pointed")}'/></svg>`,
)}")`;

/**
 * The photo covers a tall arch, so the browser needs the image's width at the arch's HEIGHT
 * (landscape covers are cropped to a central slice). Desktop arch ≤ 42rem tall; tablet arch 40vw wide
 * at 5:7; phone arch 72vw wide at 5:7. Screens denser than 2.5x are asked for about 2x: invisible in a
 * photo behind a veil, but it halves the bytes on most phones.
 */
function sizesFor(ratio: number): string {
  const r = Number.isFinite(ratio) && ratio > 0 ? ratio : 1.4;
  const desk = Math.round(Math.min(84, Math.max(28, 42 * r)));
  const tab = Math.round(Math.min(110, Math.max(40, 56 * r)));
  const phone = Math.round(Math.min(150, Math.max(72, 101 * r)));
  const dense = (vw: number) => Math.round((vw * 2) / 3);
  return [
    `(min-width: 64rem) ${desk}rem`,
    `(min-width: 40rem) and (min-resolution: 2.5dppx) ${dense(tab)}vw`,
    `(min-width: 40rem) ${tab}vw`,
    `(min-resolution: 2.5dppx) ${dense(phone)}vw`,
    `${phone}vw`,
  ].join(", ");
}

/** After the entrance (ms from data-in): the first arch lights only once the row has risen. */
const LIGHT_AFTER = 1100;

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
  // Scroll row: progress thumb (transform only), whether there is anything to scroll at all, and which
  // arch is lit (the one with keyboard focus, else the one whose start edge is nearest the snap line).
  useEffect(() => {
    const stage = stageRef.current;
    const scroller = scrollerRef.current;
    const hint = hintRef.current;
    if (!stage || !scroller || !hint) return;
    const cells = Array.from(scroller.querySelectorAll<HTMLElement>(".colonnade-cell"));
    const arcadeQuery = window.matchMedia(ARCADE_QUERY);
    const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let lightTimer: ReturnType<typeof setTimeout> | undefined;
    let canLight = false;
    /** Which arch is lit: an index, "all" (a row too short to scroll), or null (none; arcade mode). */
    let lit: number | "all" | null = null;
    /** The arch holding keyboard focus (focus-visible): it is the lit one while it has focus. */
    let focused: number | null = null;
    let rtl = false;
    let pad = 0;

    const light = (next: number | "all" | null) => {
      if (next === lit) return;
      lit = next;
      cells.forEach((cell, i) => cell.toggleAttribute("data-lit", next === "all" || next === i));
      stage.toggleAttribute("data-lighting", next !== null);
    };

    const measure = () => {
      const style = getComputedStyle(scroller);
      rtl = style.direction === "rtl";
      pad = parseFloat(style.paddingInlineStart) || 0;
    };

    const update = () => {
      frame = 0;
      const arcade = arcadeQuery.matches;
      const max = scroller.scrollWidth - scroller.clientWidth;
      const scrollable = !arcade && max > 2;
      hint.toggleAttribute("data-scrollable", scrollable);
      if (arcade) return light(null);
      if (scrollable) {
        // scrollLeft is 0 → −max in RTL (Chromium, Firefox, Safari), 0 → max in LTR.
        const progress = Math.min(1, Math.abs(scroller.scrollLeft) / max);
        hint.style.setProperty("--col-f", (scroller.clientWidth / scroller.scrollWidth).toFixed(4));
        hint.style.setProperty("--col-p", progress.toFixed(4));
      }
      // Read every position first, then write (no layout thrash).
      const box = scroller.getBoundingClientRect();
      const rects = cells.map((cell) => cell.getBoundingClientRect());
      if (!reduceQuery.matches) {
        // Drift: −1 entering from the right … 1 leaving on the left (physical, so RTL needs nothing).
        const middle = box.left + box.width / 2;
        rects.forEach((rect, i) => {
          const t = (rect.left + rect.width / 2 - middle) / (box.width / 2 + rect.width / 2);
          cells[i].style.setProperty("--col-drift", (-Math.max(-1, Math.min(1, t))).toFixed(3));
        });
      }
      if (!canLight) return light(null);
      if (!scrollable) return light("all");
      if (focused !== null) return light(focused);
      const line = rtl ? box.right - pad : box.left + pad;
      let best = -1;
      let bestDistance = Infinity;
      rects.forEach((rect, i) => {
        const distance = Math.abs((rtl ? rect.right : rect.left) - line);
        if (distance < bestDistance) {
          bestDistance = distance;
          best = i;
        }
      });
      light(best);
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const remeasure = () => {
      measure();
      schedule();
    };
    const onFocusIn = (event: FocusEvent) => {
      const target = event.target as HTMLElement;
      const cell = target.closest<HTMLElement>(".colonnade-cell");
      const i = cell ? cells.indexOf(cell) : -1;
      focused = i >= 0 && target.matches(":focus-visible") ? i : null;
      // The browser leaves a half-visible arch where it is: bring the focused one fully into the row.
      if (cell && focused !== null && !arcadeQuery.matches) {
        cell.scrollIntoView({ block: "nearest", inline: "start", behavior: reduceQuery.matches ? "auto" : "smooth" });
      }
      schedule();
    };
    const onFocusOut = (event: FocusEvent) => {
      if (scroller.contains(event.relatedTarget as Node | null)) return;
      focused = null;
      schedule();
    };

    stage.setAttribute("data-armed", "");
    measure();
    update();
    const stopInView = inView(
      stage,
      () => {
        stage.setAttribute("data-in", "");
        // Reduced motion: nothing rises, so there is nothing to wait for.
        lightTimer = setTimeout(
          () => {
            canLight = true;
            schedule();
          },
          reduceQuery.matches ? 0 : LIGHT_AFTER,
        );
      },
      { amount: 0.2 },
    );
    scroller.addEventListener("scroll", schedule, { passive: true });
    scroller.addEventListener("focusin", onFocusIn);
    scroller.addEventListener("focusout", onFocusOut);
    arcadeQuery.addEventListener("change", remeasure);
    const ro = new ResizeObserver(remeasure);
    ro.observe(scroller);
    return () => {
      stopInView();
      clearTimeout(lightTimer);
      cancelAnimationFrame(frame);
      scroller.removeEventListener("scroll", schedule);
      scroller.removeEventListener("focusin", onFocusIn);
      scroller.removeEventListener("focusout", onFocusOut);
      arcadeQuery.removeEventListener("change", remeasure);
      ro.disconnect();
    };
  }, []);

  const rows = splitRows(items);
  let index = 0;

  return (
    <div
      ref={stageRef}
      className="colonnade-stage"
      data-rows={rows.length}
      style={{ "--col-arch": ARCH_MASK } as CSSProperties}
    >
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
