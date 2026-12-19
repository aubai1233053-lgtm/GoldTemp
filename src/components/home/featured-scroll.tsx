"use client";

import { useLenis } from "lenis/react";
import {
  motion,
  motionValue,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
} from "motion/react";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { SplitReveal } from "@/components/motion/split-reveal";
import { Eyebrow } from "@/components/ui/typography";
import { dirOf, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";
import type { PieceDTO } from "@/lib/types";
import { FeaturedCard, type FeaturedCardMotion } from "./featured-card";
import { FeaturedCounter } from "./featured-counter";

type FeaturedScrollProps = {
  locale: Locale;
  t: Dictionary;
  pieces: PieceDTO[];
};

/** Desktop: the heading stays on the pinned screen. Below it, the heading scrolls away first. */
const DESKTOP_QUERY = "(min-width: 64rem)";
/**
 * Reduced motion: the same markup stands still as a grid — switched by CSS (featured.css) so the server
 * HTML and the first client render are identical (no hydration mismatch), and by this query in JS so
 * the strip stops writing motion.
 */
const STILL_QUERY = "(prefers-reduced-motion: reduce)";
/** Hairline brightness of every arch in the still grid (0 = resting gold, 1 = molten). */
const STILL_LIT = 0.35;
/** Lean of the arches per px/s of strip speed (degrees), and the most they lean. */
const SKEW_PER_SPEED = 0.0016;
const MAX_SKEW = 4.5;
/** Veil over a photo fully out of the lamp's light. */
const VEIL = 0.42;
/** How far a photo drifts inside its arch at the viewport's edges (share of the card width). */
const DRIFT = 0.07;

/** Without JavaScript nothing can drive the strip: let it scroll natively instead. */
const NOSCRIPT_CSS =
  "[data-fs-runway]{display:none!important}" +
  "[data-fs-stage]{position:relative!important;top:auto!important;height:auto!important}" +
  "[data-fs-body]{position:relative!important;top:auto!important;height:auto!important;flex:none!important;padding-block:2.5rem 4rem!important}" +
  "[data-fs-viewport]{overflow-x:auto!important;flex:none!important}" +
  "[data-fs-meter],[data-featured-counter],.fs-lamp{display:none!important}";

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** Ease in-out (cubic): the lamp lingers on each piece and crosses quickly between them. */
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/**
 * "Selected pieces": a pinned stage where vertical scroll drives a row of arch cards sideways. The
 * strip's travel is measured so it stops exactly when the last card is fully in view, and the scroll
 * runway is exactly that travel (plus a short beat on the last piece) — no dead space.
 */
export function FeaturedScroll({ locale, t, pieces }: FeaturedScrollProps) {
  if (pieces.length === 0) return null;
  return <FeaturedScrub locale={locale} t={t} pieces={pieces} />;
}

type Geometry = {
  /** Strip travel, px. */
  travel: number;
  /** Phones/tablets: heading height that scrolls by before the body pins (0 on desktop). */
  headOut: number;
  /** Each card's centre at rest (strip not moved), px from the viewport's left edge. */
  centres: number[];
  /** Distance between two card centres, px. */
  pitch: number;
  /** Card width, px. */
  width: number;
  /** Viewport width, px. */
  viewport: number;
  /** Vertical centre of each arch, px from the strip viewport's top (every other piece sits lower). */
  middles: number[];
};

function FeaturedScrub({ locale, t, pieces }: FeaturedScrollProps) {
  const count = pieces.length;
  // Scroll down → the strip slides toward its start edge: left in LTR; right in RTL, where the first
  // card sits on the right and the rest overflow to the left.
  const direction = dirOf(locale) === "rtl" ? 1 : -1;

  const sectionRef = useRef<HTMLElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLUListElement>(null);
  const geometry = useRef<Geometry>({
    travel: 0,
    headOut: 0,
    centres: [],
    pitch: 1,
    width: 1,
    viewport: 1,
    middles: [],
  });
  const indexRef = useRef(0);
  const stillRef = useRef(false);
  const [index, setIndex] = useState(0);

  const x = useMotionValue(0);
  const lampX = useMotionValue(0);
  const lampY = useMotionValue(0);
  const lampOpacity = useMotionValue(0);
  const meterX = useMotionValue(`${direction * 100}%`);
  const cards = useMemo<FeaturedCardMotion[]>(
    () =>
      Array.from({ length: count }, () => ({
        lit: motionValue(1),
        veil: motionValue(0),
        caption: motionValue(1),
        shift: motionValue(0),
      })),
    [count],
  );

  // The arches lean from their base with the strip's speed and settle, springing back, when it stops.
  // Leaning against the motion (tops trailing) mirrors by itself in RTL, where the speed changes sign.
  const speed = useVelocity(x);
  const lean = useTransform(speed, (v) => clamp(v * SKEW_PER_SPEED, -MAX_SKEW, MAX_SKEW));
  const skew = useSpring(lean, { stiffness: 120, damping: 17, mass: 0.9 });

  /** Reads the section's position and writes every motion value (one layout read per frame). */
  const update = useCallback(() => {
    const section = sectionRef.current;
    if (!section) return;
    if (stillRef.current) return;
    const g = geometry.current;
    const local = -section.getBoundingClientRect().top - g.headOut;
    const progress = g.travel > 0 ? clamp(local / g.travel, 0, 1) : 0;
    const offset = direction * progress * g.travel;
    x.set(offset);
    meterX.set(`${direction * (1 - progress) * 100}%`);

    if (g.travel <= 0 || g.centres.length < 2) {
      // Everything fits on screen: no journey, no lamp, every piece in full light.
      lampOpacity.set(0);
      cards.forEach((c) => {
        c.lit.set(1);
        c.veil.set(0);
        c.caption.set(1);
        c.shift.set(0);
      });
      return;
    }

    // The lamp dwells on a piece while it passes, then glides to the next one: between pieces k and k+1
    // it follows k, eases across, and settles on k+1 exactly when the strip has brought k+1 to where k
    // was lit. The piece it rests on is the one whose number the counter shows.
    const f = progress * (count - 1);
    const k0 = Math.min(count - 2, Math.floor(f));
    const t = f - k0;
    // Where several pieces share the screen the lamp lingers; where one piece nearly fills it (phones)
    // lingering would keep the light on a piece already sliding out, so it walks evenly instead.
    const linger = clamp((0.6 - g.pitch / g.viewport) / 0.3, 0, 1);
    const s = mix(t, ease(t), linger);
    const lamp = mix((g.centres[k0] ?? 0) + offset, (g.centres[k0 + 1] ?? 0) + offset, s);
    lampX.set(lamp);
    lampY.set(mix(g.middles[k0] ?? 0, g.middles[k0 + 1] ?? 0, s));
    // A little dimmer while it travels, full when it rests on a piece.
    lampOpacity.set(1 - 0.3 * Math.sin(Math.PI * s));
    const half = g.viewport / 2;
    for (let k = 0; k < cards.length; k++) {
      const centre = (g.centres[k] ?? 0) + offset;
      const distance = Math.min(1, Math.abs(centre - lamp) / g.pitch);
      const lit = 0.5 + 0.5 * Math.cos(Math.PI * distance);
      const c = cards[k];
      c.lit.set(lit);
      c.veil.set((1 - lit) * VEIL);
      c.caption.set(0.6 + 0.4 * lit);
      // Window parallax: the photo moves a little slower than its arch.
      const rel = clamp((centre - half) / (half + g.width / 2), -1, 1);
      c.shift.set(-rel * DRIFT * g.width);
    }

    const next = Math.round(progress * (count - 1));
    if (next !== indexRef.current) {
      indexRef.current = next;
      setIndex(next);
    }
  }, [cards, count, direction, lampOpacity, lampX, lampY, meterX, x]);

  // Measure the strip: exact travel, card centres, lamp path; then size the runway to match.
  const measure = useCallback(() => {
    const section = sectionRef.current;
    const viewport = viewportRef.current;
    const track = trackRef.current;
    const head = headRef.current;
    if (!section || !viewport || !track || !head) return;
    stillRef.current = window.matchMedia(STILL_QUERY).matches;
    if (stillRef.current) {
      // The grid stands still: no travel, no lamp, every arch at rest (CSS overrides the layout).
      geometry.current = { ...geometry.current, travel: 0, headOut: 0 };
      section.style.setProperty("--fs-travel", "0px");
      x.set(0);
      lampOpacity.set(0);
      cards.forEach((c) => {
        c.lit.set(STILL_LIT);
        c.veil.set(0);
        c.caption.set(1);
        c.shift.set(0);
      });
      return;
    }
    const viewportWidth = viewport.clientWidth;
    const travel = Math.max(0, Math.round(track.offsetWidth - viewportWidth));
    const headOut = window.matchMedia(DESKTOP_QUERY).matches ? 0 : head.offsetHeight;
    const items = Array.from(track.children) as HTMLElement[];
    const centres = items.map((li) => track.offsetLeft + li.offsetLeft + li.offsetWidth / 2);
    const viewportTop = viewport.getBoundingClientRect().top;
    const middles = items.map((li) => {
      const arch = (li.querySelector(".arch-frame") ?? li).getBoundingClientRect();
      return arch.top - viewportTop + arch.height / 2;
    });
    const width = items[0]?.offsetWidth || 1;
    const pitch = centres.length > 1 ? Math.abs(centres[1] - centres[0]) || width : width;
    geometry.current = {
      travel,
      headOut,
      centres,
      pitch,
      width,
      viewport: viewportWidth,
      middles,
    };
    section.style.setProperty("--fs-travel", `${travel}px`);
    update();
  }, [cards, lampOpacity, update, x]);

  useEffect(() => {
    const viewport = viewportRef.current;
    const track = trackRef.current;
    const head = headRef.current;
    if (!viewport || !track || !head) return;
    measure();
    const ro = new ResizeObserver(() => measure());
    ro.observe(viewport);
    ro.observe(track);
    ro.observe(head);
    window.addEventListener("resize", measure);
    // The visitor can switch reduced motion (or cross the desktop breakpoint) while the page is open.
    const queries = [STILL_QUERY, DESKTOP_QUERY].map((q) => window.matchMedia(q));
    queries.forEach((q) => q.addEventListener("change", measure));
    let alive = true;
    void document.fonts?.ready.then(() => {
      if (alive) measure();
    });
    return () => {
      alive = false;
      ro.disconnect();
      window.removeEventListener("resize", measure);
      queries.forEach((q) => q.removeEventListener("change", measure));
    };
  }, [measure]);

  // The strip clips its cards, so the browser's lazy loading would only fetch a photo once its card
  // slides into view. Load them all (low priority) once the section comes near instead.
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

  const { scrollY } = useScroll();
  useMotionValueEvent(scrollY, "change", update);

  // Keyboard: tabbing to a piece scrolls the page to the point where that piece stands in the light.
  const lenis = useLenis();
  const focusPiece = useCallback(
    (k: number) => {
      const section = sectionRef.current;
      const g = geometry.current;
      if (!section || g.travel <= 0) return;
      const progress = count > 1 ? k / (count - 1) : 0;
      const top = section.getBoundingClientRect().top + window.scrollY + g.headOut + progress * g.travel;
      if (Math.abs(top - window.scrollY) < 2) return;
      if (lenis) lenis.scrollTo(top, { duration: 0.7 });
      else window.scrollTo({ top, behavior: "auto" });
    },
    [count, lenis],
  );

  return (
    <section
      ref={sectionRef}
      aria-labelledby="pieces-title"
      className="fs-section bg-ink-2"
      style={{ "--fs-n": count } as CSSProperties}
      data-fs-section=""
    >
      <div className="fs-stage" data-fs-stage="">
        <div ref={headRef} className="shell shrink-0 pt-24 sm:pt-28 lg:pt-[5.25rem]">
          <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)_auto] lg:items-end lg:gap-x-12 xl:gap-x-20">
            <div>
              <Eyebrow>{t.home.piecesEyebrow}</Eyebrow>
              <SplitReveal
                as="h2"
                id="pieces-title"
                text={t.home.piecesTitle}
                className="display mt-4 text-[2.6rem] text-ivory sm:text-5xl xl:text-[4rem] [:lang(ar)_&]:xl:text-[3.6rem]"
              />
            </div>
            <p className="mt-4 max-w-md text-[0.95rem] leading-[1.7] text-mist lg:mt-0 lg:pb-1.5 [:lang(ar)_&]:text-base [:lang(ar)_&]:leading-[1.85]">
              {t.home.piecesText}
            </p>
            <FeaturedCounter
              className="hidden lg:flex"
              current={index + 1}
              total={count}
              size="clamp(4rem, 5.6vw, 6rem)"
              totalSize="1.2rem"
            />
          </div>
        </div>

        <div className="fs-body" data-fs-body="">
          <div ref={viewportRef} className="fs-viewport" data-fs-viewport="">
            <motion.div aria-hidden="true" className="fs-lamp" style={{ x: lampX, y: lampY, opacity: lampOpacity }}>
              <span className="fs-lamp-wash" />
              <span className="fs-lamp-halo">
                <span className="arch-mask" />
              </span>
            </motion.div>
            <motion.ul ref={trackRef} role="list" className="fs-track" style={{ x }}>
              {pieces.map((piece, i) => (
                <FeaturedCard
                  key={piece.id}
                  piece={piece}
                  index={i}
                  locale={locale}
                  viewLabel={t.ui.view}
                  motionValues={cards[i]}
                  skew={skew}
                  revealDelay={i < 5 ? i * 0.1 : 0}
                  eager={near}
                  onKeyboardFocus={focusPiece}
                />
              ))}
            </motion.ul>
          </div>

          <div className="fs-foot" data-fs-meter="">
            <FeaturedCounter className="lg:hidden" current={index + 1} total={count} size="3.25rem" totalSize="1rem" />
            <div className="fs-meter" aria-hidden="true">
              {count > 1 &&
                pieces.map((piece, i) => (
                  <span
                    key={piece.id}
                    className="fs-tick"
                    style={{ insetInlineStart: `${(i / (count - 1)) * 100}%` }}
                  />
                ))}
              <motion.div className="fs-meter-fill" style={{ x: meterX }} />
            </div>
          </div>
        </div>
      </div>
      {/* The scroll distance the screen stays pinned for (travel + a beat): plain flow, no measuring. */}
      <div aria-hidden="true" className="fs-runway" data-fs-runway="" />

      <noscript>
        <style>{NOSCRIPT_CSS}</style>
      </noscript>
    </section>
  );
}
