"use client";

import Image from "next/image";
import Link from "next/link";
import { inView } from "motion/react";
import { useEffect, useId, useRef, type CSSProperties } from "react";
import { BrandMark } from "@/components/brand/logo";

/* ==========================================================================
   The Colonnade — the homepage collections as an arcade of tall pointed arches.
   Desktop (wide + hover): one row of arches (two rows above MAX_PER_ROW). One arch stands open — the one
   under the pointer, else the one with keyboard focus, else the resting one (data-rest: the first arch
   once the row has risen, then the last one looked at). It is wider, lit, gilded and captioned; the
   others narrow and step back. The layout never changes: every slot keeps its width, the arches slide
   (translate) and each arch's shape is a clip-path polygon whose width eases (colonnade.css). So the
   widening costs no layout and no layout shift.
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
  /**
   * The cover photo, decorative here: the link is named by the collection's name and count, so the photo
   * has an empty alt. ratio = width / height of the photo, for `sizes`.
   */
  cover: { url: string; ratio: number } | null;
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

/** How much the open arch's slot grows relative to the others: more arches, more contrast. */
function openFactor(n: number): number {
  return Math.min(3.4, Math.max(1.8, 0.35 * n + 0.6));
}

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

/** After the entrance (ms from data-in): the first arch opens (lights) only once the row has risen. */
const LIGHT_AFTER = 1000;
/** Same, when the row was already on screen at hydration and so never rose: a short beat, then it opens. */
const LIGHT_UNARMED = 450;

export function ColonnadeArcade({ items, exploreLabel, cursorLabel, hintLabel }: ColonnadeArcadeProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLDivElement>(null);

  // The arches rise in sequence the first time the colonnade comes into view (CSS does the motion).
  // "armed" lowers them only once JavaScript runs, so without it nothing is ever displaced.
  // Arcade: which arch rests open (data-rest). Scroll row: progress thumb (transform only), whether there
  // is anything to scroll at all, and which arch is lit (the one with keyboard focus, else the one whose
  // start edge is nearest the snap line).
  useEffect(() => {
    const stage = stageRef.current;
    const scroller = scrollerRef.current;
    const hint = hintRef.current;
    if (!stage || !scroller || !hint) return;
    const cells = Array.from(scroller.querySelectorAll<HTMLElement>(".colonnade-cell"));
    const rows = Array.from(scroller.querySelectorAll<HTMLElement>(".colonnade-row"));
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
    /** Last --col-drift written per arch: arches far off the row clamp to ±1 and are not written again. */
    const drift = cells.map(() => "");

    /** Arcade: the arch that stays open while nothing is hovered or focused (one per row). */
    const rest = (cell: HTMLElement) => {
      if (cell.hasAttribute("data-rest")) return;
      cell.parentElement?.querySelector(":scope > [data-rest]")?.removeAttribute("data-rest");
      cell.setAttribute("data-rest", "");
    };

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
          const value = (-Math.max(-1, Math.min(1, t))).toFixed(3);
          if (value === drift[i]) return;
          drift[i] = value;
          cells[i].style.setProperty("--col-drift", value);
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
      if (cell && focused !== null) {
        if (arcadeQuery.matches) {
          // The arch keyboard focus opened stays open when focus moves on.
          if (!reduceQuery.matches) rest(cell);
        } else {
          // The browser leaves a half-visible arch where it is: bring the focused one fully into the row.
          cell.scrollIntoView({ block: "nearest", inline: "start", behavior: reduceQuery.matches ? "auto" : "smooth" });
        }
      }
      schedule();
    };
    const onFocusOut = (event: FocusEvent) => {
      if (scroller.contains(event.relatedTarget as Node | null)) return;
      focused = null;
      schedule();
    };
    // Arcade: the arch the pointer last rested on stays open after the pointer leaves the row.
    const onPointerOver = (event: PointerEvent) => {
      if (event.pointerType === "touch" || !arcadeQuery.matches || reduceQuery.matches) return;
      const cell = (event.target as Element).closest<HTMLElement>(".colonnade-cell");
      if (cell) rest(cell);
    };

    // Arm the entrance only while the colonnade is still off screen: if it is already in view when the
    // page hydrates (a slow phone, a restored scroll position), the visitor is looking at it, and hiding
    // it to play the rise would read as a flicker.
    const stageBox = stage.getBoundingClientRect();
    const armed = stageBox.top >= window.innerHeight || stageBox.bottom <= 0;
    if (armed) stage.setAttribute("data-armed", "");
    measure();
    update();
    const stopInView = inView(
      stage,
      () => {
        stage.setAttribute("data-in", "");
        // Reduced motion: nothing rises, so there is nothing to wait for; nor when the row never armed.
        lightTimer = setTimeout(
          () => {
            canLight = true;
            // Arcade: the first arch of each row opens by itself (unless the pointer chose one already),
            // so the colonnade shows what it does before anyone hovers it. Not under reduced motion.
            if (!reduceQuery.matches) {
              rows.forEach((row) => {
                const first = row.firstElementChild;
                if (first instanceof HTMLElement && !row.querySelector(":scope > [data-rest]")) rest(first);
              });
            }
            schedule();
          },
          reduceQuery.matches ? 0 : armed ? LIGHT_AFTER : LIGHT_UNARMED,
        );
      },
      { amount: 0.2 },
    );
    scroller.addEventListener("scroll", schedule, { passive: true });
    scroller.addEventListener("focusin", onFocusIn);
    scroller.addEventListener("focusout", onFocusOut);
    scroller.addEventListener("pointerover", onPointerOver);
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
      scroller.removeEventListener("pointerover", onPointerOver);
      arcadeQuery.removeEventListener("change", remeasure);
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
            // Share of the row the open arch's slot takes (colonnade.css derives every width from it).
            "--col-k": (open / (row.length - 1 + open)).toFixed(4),
          } as CSSProperties;
          return (
            <ul key={r} role="list" className="colonnade-row" style={rowStyle}>
              {row.map((item, j) => (
                <ColonnadeArch
                  key={item.id}
                  item={item}
                  index={index++}
                  slot={j}
                  exploreLabel={exploreLabel}
                  cursorLabel={cursorLabel}
                />
              ))}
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
  slot,
  exploreLabel,
  cursorLabel,
}: {
  item: ColonnadeItem;
  /** Position in the whole colonnade (entrance order). */
  index: number;
  /** Position within its row (the arcade's geometry). */
  slot: number;
  exploreLabel: string;
  cursorLabel: string;
}) {
  const id = useId();
  const nameId = `${id}-name`;
  const countId = `${id}-count`;

  return (
    <li className="colonnade-cell" style={{ "--i": index, "--col-j": slot } as CSSProperties}>
      {/* Named "Rings, 4 pieces": the destination first, then what it holds. */}
      <Link
        href={item.href}
        className="colonnade-arch"
        aria-labelledby={`${nameId} ${countId}`}
        data-cursor-label={cursorLabel}
      >
        <div className="colonnade-rise" data-reveal="">
          {/* The arch: as wide as the open arch, its visible shape clipped by colonnade.css. */}
          <div className="colonnade-frame">
            <div className="colonnade-window">
              <div className="colonnade-media">
                {item.cover ? (
                  <Image src={item.cover.url} alt="" fill sizes={sizesFor(item.cover.ratio)} quality={80} className="object-cover" />
                ) : (
                  <span className="colonnade-mark">
                    <BrandMark />
                  </span>
                )}
              </div>
              <span aria-hidden="true" className="colonnade-veil" />
              <span aria-hidden="true" className="colonnade-shade" />
              <span aria-hidden="true" className="colonnade-foot" />
              <span aria-hidden="true" className="colonnade-glow" />
              {/* Closed desktop label: the name set vertically, like the spine of a book. */}
              <span aria-hidden="true" className="colonnade-spine">
                <span className="colonnade-spine-name">{item.name}</span>
                <span className="colonnade-spine-count">{item.count}</span>
              </span>
              <div className="colonnade-caption">
                <span id={countId} className="colonnade-count">
                  {item.count}
                </span>
                <h3 id={nameId} className="colonnade-name display">
                  {item.name}
                </h3>
                <span className="colonnade-explore">
                  {exploreLabel}
                  <span aria-hidden="true" className="colonnade-explore-line" />
                </span>
              </div>
            </div>
            {/* The arch's hairline, drawn from both feet to the apex as the arch rises. */}
            <span aria-hidden="true" className="colonnade-line">
              <span className="colonnade-band" />
            </span>
            {/* Gilded line that climbs from both feet to the apex when the arch opens, and its bloom. */}
            <span aria-hidden="true" className="colonnade-ring">
              <span className="colonnade-band">
                <span className="colonnade-tip">
                  <span className="colonnade-tip-light" />
                </span>
              </span>
            </span>
            <span aria-hidden="true" className="colonnade-ring colonnade-bloom">
              <span className="colonnade-band">
                <span className="colonnade-tip">
                  <span className="colonnade-tip-light" />
                </span>
              </span>
            </span>
            {/* Keyboard focus: a second arch line outside the first, like a mihrab niche. */}
            <span aria-hidden="true" className="colonnade-focus colonnade-band" />
            {/* Light spilling from the open arch onto the floor. */}
            <span aria-hidden="true" className="colonnade-floor" />
          </div>
          {/* Arcade: the pointer's target — the arch's current slot, so neighbours abut with no dead gap. */}
          <span aria-hidden="true" className="colonnade-hit" />
        </div>
      </Link>
    </li>
  );
}
