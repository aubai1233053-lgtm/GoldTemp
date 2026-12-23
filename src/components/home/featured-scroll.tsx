"use client";

import { useLenis } from "lenis/react";
import { motion, useMotionValue, useSpring, useTransform, useVelocity } from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type FocusEvent } from "react";
import { SplitReveal } from "@/components/motion/split-reveal";
import { Eyebrow } from "@/components/ui/typography";
import { dirOf, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";
import type { PieceDTO } from "@/lib/types";
import { FeaturedCard } from "./featured-card";
import { FeaturedCounter } from "./featured-counter";
import { FeaturedName } from "./featured-name";

type FeaturedScrollProps = {
  locale: Locale;
  t: Dictionary;
  pieces: PieceDTO[];
};

/** New strings (not in the dictionaries yet). */
const copy = {
  ar: { hint: "اسحب للتصفّح" },
  en: { hint: "Swipe to browse" },
} as const;

/**
 * The vitrine runs only here (keep identical to the vitrine query in featured.css). Elsewhere the same
 * markup is a native row (no JavaScript, short viewports: landscape phones, 200% zoom) or a still grid
 * (reduced motion), switched by CSS so the server HTML and the first client render always match.
 */
const VITRINE_QUERY = "(scripting: enabled) and (prefers-reduced-motion: no-preference) and (height > 33rem)";
/** Desktop: the heading stays on the pinned screen. Below it, the heading scrolls away first. */
const DESKTOP_QUERY = "(min-width: 64rem)";
/** How much the pieces linger in place between two glides (0 = constant speed, 1 = ease in-out). */
const LINGER = 0.65;
/** Lean of the row per px/s of its speed (degrees), and the most it leans. */
const SKEW_PER_SPEED = 0.0011;
const MAX_SKEW = 3;
/** Swipes: share of a piece's travel a release past which the line moves on, and a flick's speed (px/ms). */
const SWIPE_COMMIT = 0.22;
const FLICK = 0.35;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** Ease in-out (cubic). */
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
/** Scroll position (in pieces, 0…count − 1) → where the line stands: it lingers on each piece. */
const shape = (f: number) => {
  const k = Math.floor(f);
  const t = f - k;
  return k + mix(t, ease(t), LINGER);
};
/** The inverse of shape(): where the page must scroll for the line to stand at `p` (bisection). */
const unease = (p: number) => {
  const k = Math.floor(p);
  let lo = 0;
  let hi = 1;
  for (let i = 0; i < 18; i++) {
    const m = (lo + hi) / 2;
    if (shape(k + m) < p) lo = m;
    else hi = m;
  }
  return k + (lo + hi) / 2;
};
const round = (v: number, digits: number) => Math.round(v * 10 ** digits) / 10 ** digits;

type Geometry = {
  /** Section's top, px from the document's top. */
  top: number;
  /** Phones/tablets: heading height that scrolls by before the body pins (0 on desktop). */
  headOut: number;
  /** Scroll distance from the first piece to the last, px. */
  travel: number;
  /** Width of the piece in the light (every card's layout width), px. */
  width: number;
  /** Start edge of the piece in the light, px from the row's inline start. */
  edge: number;
  /** Row width, px. */
  viewport: number;
  /** Scale of the pieces in line. */
  small: number;
  /** Gap between the lit piece and the queue, and between two pieces in line, px. */
  gapLit: number;
  gapLine: number;
};

/**
 * "Selected pieces": the vitrine. A pinned screen where scrolling brings the pieces, one at a time, into a
 * large lit niche; the rest wait in line at half size and leave toward the start edge; the name of the
 * piece in the light is set large above the queue. One transform per card on screen, written only when it
 * changes; geometry is measured on resize, never while scrolling.
 */
export function FeaturedScroll({ locale, t, pieces }: FeaturedScrollProps) {
  if (pieces.length === 0) return null;
  return <FeaturedVitrine locale={locale} t={t} pieces={pieces} />;
}

function FeaturedVitrine({ locale, t, pieces }: FeaturedScrollProps) {
  const count = pieces.length;
  const local = copy[locale];
  /** +1: the row reads left to right; -1: right to left (Arabic), where everything mirrors. */
  const sign = dirOf(locale) === "rtl" ? -1 : 1;

  const sectionRef = useRef<HTMLElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLUListElement>(null);
  const lampRef = useRef<HTMLDivElement>(null);
  const meterRef = useRef<HTMLDivElement>(null);
  const runwayRef = useRef<HTMLDivElement>(null);
  const geometry = useRef<Geometry | null>(null);
  /** Last transform written to each card (and the lamp / meter), so unchanged values are never rewritten. */
  const written = useRef<string[]>([]);
  const indexRef = useRef(0);
  const [index, setIndex] = useState(0);

  // The row leans from its baseline with its speed and springs back when it stops; tops trail the
  // motion, which mirrors by itself in Arabic, where the speed changes sign.
  const glide = useMotionValue(0);
  const speed = useVelocity(glide);
  const lean = useTransform(speed, (v) => clamp(v * SKEW_PER_SPEED, -MAX_SKEW, MAX_SKEW));
  const skew = useSpring(lean, { stiffness: 120, damping: 18, mass: 0.9 });

  /** Where the line stands: 0 = first piece in the light, count − 1 = last. */
  const position = useCallback(() => {
    const g = geometry.current;
    if (!g || g.travel <= 0) return 0;
    const progress = clamp((window.scrollY - g.top - g.headOut) / g.travel, 0, 1);
    return shape(progress * (count - 1));
  }, [count]);

  /** Writes the line at a position: one transform per card that changed, the lamp, the meter. */
  const paint = useCallback(
    (f: number) => {
      const g = geometry.current;
      const track = trackRef.current;
      if (!g || !track) return;
      const { width: w, edge, viewport, small, gapLit, gapLine } = g;
      const smallStep = w * small + gapLine;
      /** Start edge of a card `d` places from the light (fractional between two places). */
      const place = (d: number) => {
        if (d >= 1) return edge + w + gapLit + (d - 1) * smallStep;
        if (d >= 0) return mix(edge, edge + w + gapLit, d);
        const out = -smallStep; // just past the start edge
        if (d >= -1) return mix(edge, out, -d);
        return out + (d + 1) * smallStep;
      };
      const cards = track.children;
      for (let k = 0; k < cards.length; k++) {
        const d = k - f;
        // Far out of sight on either side: park the card just outside the row.
        const start = clamp(place(d), -w - 40, viewport + 40);
        const scale = Math.abs(d) >= 1 ? small : mix(1, small, Math.abs(d));
        const value = `translate3d(${round(sign * (start - edge), 1)}px,0,0) scale(${round(scale, 4)})`;
        if (written.current[k] !== value) {
          written.current[k] = value;
          (cards[k] as HTMLElement).style.transform = value;
        }
      }
      const t = f - Math.floor(f);
      const light = String(round(1 - 0.35 * Math.sin(Math.PI * t), 3));
      if (lampRef.current && written.current[count] !== light) {
        written.current[count] = light;
        lampRef.current.style.opacity = light;
      }
      const meter = `translate3d(${round(-sign * (1 - (count > 1 ? f / (count - 1) : 1)) * 100, 2)}%,0,0)`;
      if (meterRef.current && written.current[count + 1] !== meter) {
        written.current[count + 1] = meter;
        meterRef.current.style.transform = meter;
      }
      glide.set(-sign * f * (w + gapLit));
      const next = clamp(Math.round(f), 0, count - 1);
      if (next !== indexRef.current) {
        indexRef.current = next;
        setIndex(next);
      }
    },
    [count, glide, sign],
  );

  const lastPosition = useRef(Number.NaN);
  const update = useCallback(() => {
    if (!geometry.current) return;
    const f = position();
    if (f === lastPosition.current) return; // the page moved, but not this section's line
    lastPosition.current = f;
    paint(f);
  }, [paint, position]);

  /** Leaves the vitrine (short viewport, reduced motion): hand every element back to CSS. */
  const release = useCallback(() => {
    geometry.current = null;
    written.current = [];
    sectionRef.current?.removeAttribute("data-fs-live");
    for (const card of Array.from(trackRef.current?.children ?? [])) (card as HTMLElement).style.transform = "";
    if (lampRef.current) lampRef.current.style.opacity = "";
    if (meterRef.current) meterRef.current.style.transform = "";
    glide.jump(0);
    if (indexRef.current !== 0) {
      indexRef.current = 0;
      setIndex(0);
    }
  }, [glide]);

  // Measure once, then again on any resize: card size, edges, travel, the section's place on the page.
  const measure = useCallback(() => {
    const section = sectionRef.current;
    const track = trackRef.current;
    const head = headRef.current;
    const runway = runwayRef.current;
    const first = track?.firstElementChild as HTMLElement | null;
    if (!section || !track || !head || !runway || !first) return;
    if (!window.matchMedia(VITRINE_QUERY).matches) {
      if (geometry.current || section.hasAttribute("data-fs-live")) release();
      return;
    }
    const css = getComputedStyle(section);
    const width = first.offsetWidth;
    const viewport = track.clientWidth;
    const edge = sign === 1 ? first.offsetLeft : viewport - first.offsetLeft - width;
    geometry.current = {
      top: section.getBoundingClientRect().top + window.scrollY,
      headOut: window.matchMedia(DESKTOP_QUERY).matches ? 0 : head.offsetHeight,
      travel: parseFloat(getComputedStyle(runway).height) || 0,
      width,
      edge,
      viewport,
      small: parseFloat(css.getPropertyValue("--fs-small")) || 0.5,
      gapLit: (parseFloat(css.getPropertyValue("--fs-g1")) || 0) * width,
      gapLine: (parseFloat(css.getPropertyValue("--fs-g2")) || 0) * width,
    };
    written.current = [];
    lastPosition.current = position();
    paint(lastPosition.current);
    // Same task as the first transforms: CSS stops drawing the first state as they land (no flash).
    section.setAttribute("data-fs-live", "");
  }, [paint, position, release, sign]);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    let frame = 0;
    const remeasure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener("scroll", update, { passive: true });
    // The section's own size, and anything above it changing height (images, fonts, the colonnade).
    const ro = new ResizeObserver(remeasure);
    ro.observe(section);
    ro.observe(document.body);
    // The visitor can switch reduced motion, or cross a breakpoint, while the page is open.
    const queries = [VITRINE_QUERY, DESKTOP_QUERY].map((q) => window.matchMedia(q));
    queries.forEach((q) => q.addEventListener("change", remeasure));
    let alive = true;
    void document.fonts?.ready.then(() => {
      if (alive) remeasure();
    });
    window.addEventListener("load", remeasure);
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("load", remeasure);
      ro.disconnect();
      queries.forEach((q) => q.removeEventListener("change", remeasure));
    };
  }, [measure, update]);

  // The row is clipped, so the browser's lazy loading would only fetch a photo once its card slides into
  // view. Load them all (low priority) once the section comes near instead.
  const [near, setNear] = useState(false);
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setNear(true);
        io.disconnect();
      },
      { rootMargin: "120% 0px" },
    );
    io.observe(section);
    return () => io.disconnect();
  }, []);

  const lenis = useLenis();
  /** Page scroll for a scroll position in pieces (a whole number: that piece stands in the light). */
  const scrollFor = useCallback(
    (f: number) => {
      const g = geometry.current;
      if (!g) return null;
      return g.top + g.headOut + (count > 1 ? clamp(f, 0, count - 1) / (count - 1) : 0) * g.travel;
    },
    [count],
  );
  const glideTo = useCallback(
    (top: number, duration: number) => {
      if (Math.abs(top - window.scrollY) < 2) return;
      if (lenis) lenis.scrollTo(top, { duration, force: true });
      else window.scrollTo({ top, behavior: "smooth" });
    },
    [lenis],
  );

  // Keyboard: tabbing to a piece scrolls the page to where that piece stands in the light.
  const focusPiece = useCallback(
    (k: number) => {
      const top = scrollFor(k);
      if (top !== null) glideTo(top, 0.7);
    },
    [glideTo, scrollFor],
  );

  // Tabbing out of the strip while that glide still runs: stop it where it is, so it cannot drag the page
  // back over the element that now has focus, and bring that element into view.
  const onBlur = (event: FocusEvent<HTMLElement>) => {
    const next = event.relatedTarget as HTMLElement | null;
    if (!next || event.currentTarget.contains(next)) return;
    if (lenis?.isScrolling === "smooth") lenis.scrollTo(window.scrollY, { immediate: true, force: true });
    requestAnimationFrame(() => {
      const rect = next.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > window.innerHeight) next.scrollIntoView({ block: "nearest" });
    });
  };

  // Touch: a sideways swipe on the row moves the line under the finger (by scrolling the page the
  // matching distance) and, on release, settles it on a piece. Vertical pans stay native (pan-y).
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    let x0 = 0;
    let y0 = 0;
    let piece0 = 0;
    let axis: "x" | "y" | null = null;
    let lastX = 0;
    let lastT = 0;
    let velocity = 0;
    /** Swipe px per piece: dragging the next piece across its travel brings it into the light. */
    let span = 1;

    const onStart = (event: TouchEvent) => {
      const g = geometry.current;
      const touch = event.touches[0];
      if (!g || !touch || event.touches.length !== 1 || count < 2) {
        axis = "y";
        return;
      }
      // A finger on a settling glide catches it where it is.
      if (lenis?.isScrolling === "smooth") lenis.scrollTo(window.scrollY, { immediate: true, force: true });
      x0 = lastX = touch.clientX;
      y0 = touch.clientY;
      lastT = event.timeStamp;
      velocity = 0;
      piece0 = position();
      span = g.width + g.gapLit;
      axis = null;
    };
    const onMove = (event: TouchEvent) => {
      const touch = event.touches[0];
      if (axis === "y" || !touch || !geometry.current) return;
      const dx = touch.clientX - x0;
      const dy = touch.clientY - y0;
      if (axis === null) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        axis = Math.abs(dx) > Math.abs(dy) * 1.2 ? "x" : "y";
        if (axis === "y") return;
      }
      const dt = event.timeStamp - lastT;
      if (dt > 0) velocity = mix(velocity, (touch.clientX - lastX) / dt, 0.6);
      lastX = touch.clientX;
      lastT = event.timeStamp;
      const top = scrollFor(unease(piece0 - (sign * dx) / span));
      if (top !== null) window.scrollTo(0, top);
    };
    const onEnd = () => {
      if (axis !== "x") return;
      axis = null;
      const from = Math.round(piece0);
      const moved = position() - piece0;
      const flick = -sign * velocity; // > 0: toward the next piece
      let target = from;
      if (Math.abs(flick) > FLICK) target = from + Math.sign(flick);
      else if (Math.abs(moved) > SWIPE_COMMIT) target = from + Math.sign(moved);
      const top = scrollFor(clamp(target, 0, count - 1));
      // Next frame: Lenis stops any running glide when it sees the touch end (after this listener), and
      // the last drag position has landed by then.
      if (top !== null) requestAnimationFrame(() => glideTo(top, 0.55));
    };

    viewport.addEventListener("touchstart", onStart, { passive: true });
    viewport.addEventListener("touchmove", onMove, { passive: true });
    viewport.addEventListener("touchend", onEnd);
    viewport.addEventListener("touchcancel", onEnd);
    return () => {
      viewport.removeEventListener("touchstart", onStart);
      viewport.removeEventListener("touchmove", onMove);
      viewport.removeEventListener("touchend", onEnd);
      viewport.removeEventListener("touchcancel", onEnd);
    };
  }, [count, glideTo, lenis, position, scrollFor, sign]);

  // The heading and the meter's ticks never change with the piece in the light: keep the same elements,
  // so a change of piece re-renders the name, the counters and two cards, not the headline's words.
  const head = useMemo(
    () => (
      <div ref={headRef} className="shell shrink-0 pt-24 sm:pt-28 lg:pt-[5.25rem]">
        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:items-end lg:gap-x-16">
          <div>
            <Eyebrow>{t.home.piecesEyebrow}</Eyebrow>
            <SplitReveal
              as="h2"
              id="pieces-title"
              text={t.home.piecesTitle}
              className="display mt-4 text-[2.6rem] text-ivory sm:text-5xl xl:text-[3.75rem] [:lang(ar)_&]:xl:text-[3.4rem]"
            />
          </div>
          <p className="mt-4 max-w-md text-[0.95rem] leading-[1.7] text-mist lg:mt-0 lg:pb-1.5 [:lang(ar)_&]:text-base [:lang(ar)_&]:leading-[1.85]">
            {t.home.piecesText}
          </p>
        </div>
      </div>
    ),
    [t],
  );
  const ticks = useMemo(
    () =>
      count > 1
        ? pieces.map((piece, i) => (
            <span key={piece.id} className="fs-tick" style={{ insetInlineStart: `${(i / (count - 1)) * 100}%` }} />
          ))
        : null,
    [count, pieces],
  );

  return (
    <section
      ref={sectionRef}
      aria-labelledby="pieces-title"
      className="fs-section section-blend"
      style={{ "--fs-n": count } as CSSProperties}
      data-fs-section=""
      onBlur={onBlur}
    >
      <div className="fs-stage" data-fs-stage="">
        {head}

        <div className="fs-body" data-fs-body="">
          <div ref={viewportRef} className="fs-viewport" data-fs-viewport="">
            <div className="fs-scene">
              <FeaturedName
                locale={locale}
                pieces={pieces}
                index={index}
                counter={
                  <FeaturedCounter
                    current={index + 1}
                    total={count}
                    size="clamp(3rem, 4.2vw, 4.75rem)"
                    totalSize="1.1rem"
                  />
                }
              />
              <div className="fs-box">
                <div ref={lampRef} aria-hidden="true" className="fs-lamp">
                  <span className="fs-lamp-on">
                    <span className="fs-lamp-wash" />
                    <span className="fs-lamp-halo">
                      <span className="arch-mask" />
                    </span>
                  </span>
                </div>
                <motion.ul ref={trackRef} role="list" className="fs-track" style={{ skewX: skew }}>
                  {pieces.map((piece, i) => (
                    <FeaturedCard
                      key={piece.id}
                      piece={piece}
                      index={i}
                      locale={locale}
                      viewLabel={t.ui.view}
                      active={i === index}
                      reveal={i < 6 ? "view" : "none"}
                      revealDelay={i < 6 ? i * 0.12 : 0}
                      eager={near}
                      onKeyboardFocus={focusPiece}
                    />
                  ))}
                </motion.ul>
              </div>
            </div>
          </div>

          <div className="fs-foot" data-fs-meter="">
            <FeaturedCounter current={index + 1} total={count} size="2.75rem" totalSize="0.95rem" />
            <div className="fs-meter" aria-hidden="true">
              {ticks}
              <div ref={meterRef} className="fs-meter-fill" />
            </div>
            <p className="fs-hint" aria-hidden="true">
              <svg aria-hidden="true" viewBox="0 0 26 12" fill="none" stroke="currentColor" strokeWidth="1">
                <path d="M1 6h24M20 1l5 5-5 5" />
              </svg>
              {local.hint}
            </p>
          </div>
        </div>
      </div>
      {/* The scroll distance the screen stays pinned for (travel + a beat): plain flow, no measuring. */}
      <div ref={runwayRef} aria-hidden="true" className="fs-runway" data-fs-runway="" />
    </section>
  );
}
