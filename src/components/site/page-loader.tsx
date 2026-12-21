"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { BrandMark } from "@/components/brand/logo";
import { MoltenGold } from "@/components/motion/molten-gold";
import { cn } from "@/lib/utils";

import { LOADER_EXIT_EVENT } from "./loader-gate";
import { LOADER_OPENING_ATTR, LOADER_SEEN_ATTR as SEEN_ATTR, LOADER_SESSION_KEY as SESSION_KEY } from "./page-loader-boot";
import { LOADER_CAP_MS, endWarmUp, pageReady } from "./page-ready";

/** The loader has opened, or was never needed, in this document. */
let seen = false;

/**
 * Whether this visit has had its loader. The attribute alone does not tell: a language switch mounts the
 * other language's whole layout, and React strips <html> of its attributes when it does.
 */
function alreadySeen(): boolean {
  if (seen || document.documentElement.hasAttribute(SEEN_ATTR)) return true;
  try {
    return sessionStorage.getItem(SESSION_KEY) === "1";
  } catch {
    return false; // private mode
  }
}

/** Shortest time the loader stays up, measured from the start of the page load (its outline has drawn by then). */
const MIN_MS = 1150;
/**
 * The gold's level, 0–1 of the vessel. Until hydration it rises to LEVEL_START by CSS alone
 * (molten-loader-rise-half in motion-molten.css); from there it follows the real progress and fills the
 * vessel when the page is ready.
 */
const LEVEL_START = 0.5;
const LEVEL_WAITING = 0.92;
/** How long the gold takes to a new level while loading, and to the brim at the end. */
const RISE_MS = 700;
const FILL_MS = 380;
/** The screen opening through the arch. */
const EXIT_MS = 820;
/** Reduced motion: a plain fade. */
const REDUCED_EXIT_MS = 240;

/** Height of the arch's pointed top as a fraction of its height (matches archPath in motion/arch.tsx). */
const SPRING = 0.36;

/**
 * Pointed arch in a box: flat base, straight sides, two curves meeting at the apex. `closed: false`
 * leaves the base open (a hairline standing on the floor).
 */
function archPath(x: number, y: number, w: number, h: number, digits = 2, closed = true): string {
  const s = SPRING * h;
  const f = (v: number) => Number(v.toFixed(digits));
  const X = (u: number) => f(x + u * w);
  return (
    `M${X(0)} ${f(y + h)}L${X(0)} ${f(y + s)}` +
    `C${X(0)} ${f(y + s * 0.42)} ${X(0.3)} ${f(y + s * 0.12)} ${X(0.5)} ${f(y)}` +
    `C${X(0.7)} ${f(y + s * 0.12)} ${X(1)} ${f(y + s * 0.42)} ${X(1)} ${f(y + s)}` +
    `L${X(1)} ${f(y + h)}${closed ? "Z" : ""}`
  );
}

const ARCH_UNIT = archPath(0, 0, 1, 1, 4);
/*
 * Outline geometry, in the vessel's own units: the vessel is 100 × 145 (its CSS aspect ratio). The
 * outline SVG's viewBox adds a margin for the outer hairline; .molten-loader__draw in
 * motion-molten.css positions the SVG box by the same margin (-9, -13, 118 × 160).
 */
const OUTLINE_VIEWBOX = "-9 -13 118 160";
const OUTLINE = archPath(0, 0, 100, 145);
// A second, fainter hairline outside the first, as on the brand's lobed emblem.
const OUTLINE_OUTER = archPath(-7, -10, 114, 155, 2, false);

/** Accelerating curve for the exit: the arch opens gently, then the eye rushes through it. */
const easeIn = (t: number) => Math.pow(t, 1.8);
const smooth = (t: number) => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};

/**
 * First-visit session loader: a pointed-arch vessel draws its gold outline and fills with molten
 * gold behind the brand monogram, then the screen opens through an arch growing from the centre.
 *
 * It opens once the page behind it is ready to use: interactive, its photographs loaded (also those
 * further down), its molten gold drawn and the browser keeping up (page-ready.ts), or after
 * LOADER_CAP_MS at the latest. The level of the gold shows how far that is.
 *
 * It is part of the server-rendered HTML so it covers the page from the very first paint; the page
 * is never visible before it. Until hydration it is driven by CSS alone (outline, rising fill, CSS
 * gradient gold); the WebGL gold fades in once it hydrates. Returning visitors are marked by
 * PageLoaderBoot and the loader is hidden by CSS before anything is painted.
 */
export function PageLoader() {
  // `seen` is only ever set in the browser, after hydration: the server and the hydrating render agree.
  const [phase, setPhase] = useState<"show" | "full" | "exit" | "done">(() => (seen ? "done" : "show"));
  const curtainRef = useRef<HTMLDivElement>(null);
  const vesselRef = useRef<HTMLDivElement>(null);
  const traceRef = useRef<SVGPathElement>(null);
  const screenRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLDivElement>(null);
  const fillInnerRef = useRef<HTMLDivElement>(null);

  // Before paint: put back what React stripped from <html> (alreadySeen), so the CSS keyed on it holds.
  useLayoutEffect(() => {
    if (alreadySeen()) document.documentElement.setAttribute(SEEN_ATTR, "");
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    // Already seen this session: CSS has kept it hidden from the first paint; drop it from the page
    // (and its dormant MoltenGold) once hydrated.
    if (alreadySeen()) {
      seen = true;
      const id = requestAnimationFrame(() => setPhase("done"));
      return () => cancelAnimationFrame(id);
    }

    let cancelled = false;
    let finished = false;
    let raf = 0;
    const timers: number[] = [];
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    /** Raise the gold to `level` (never down). Compositor-only, like the CSS rise it takes over from. */
    let level = LEVEL_START;
    const raise = (to: number, ms: number) => {
      const fill = fillRef.current;
      const inner = fillInnerRef.current;
      if (reduced || !fill || !inner || to <= level) return;
      level = to;
      const from = new DOMMatrixReadOnly(getComputedStyle(fill).transform).m42;
      const goal = (1 - to) * fill.offsetHeight;
      const timing: KeyframeAnimationOptions = { duration: ms, easing: "cubic-bezier(0.3, 0, 0.3, 1)", fill: "forwards" };
      // The inner box moves the other way by the same distance: the gold stays put, only its surface travels.
      fill.animate([{ transform: `translateY(${from}px)` }, { transform: `translateY(${goal}px)` }], timing);
      inner.animate([{ transform: `translateY(${-from}px)` }, { transform: `translateY(${-goal}px)` }], timing);
    };

    /** The arch hole: cut it into the curtain, trace it in gold, swell and dissolve the vessel. */
    const openArch = () => {
      const curtain = curtainRef.current;
      const vessel = vesselRef.current;
      const trace = traceRef.current;
      if (!curtain || !vessel || !trace) return;
      const rect = vessel.getBoundingClientRect();
      // The curtain's own box (not innerWidth/innerHeight, which differ with mobile toolbars and scrollbars).
      const vw = curtain.clientWidth;
      const vh = curtain.clientHeight;
      if (!rect.width || !rect.height || !vw || !vh) return;
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const w0 = rect.width;
      const h0 = rect.height;
      // Final size: spring line above the top edge, base below the bottom, sides beyond both edges.
      const hCover = Math.max(cy / (0.5 - SPRING), 2 * (vh - cy), 2 * Math.max(cx, vw - cx) * (h0 / w0)) * 1.04;
      const growth = hCover / h0;
      const start = performance.now();

      const step = (now: number) => {
        if (cancelled) return;
        // rAF timestamps mark the frame start, which can precede `start`: clamp to 0.
        const t = Math.min(Math.max((now - start) / EXIT_MS, 0), 1);
        // Geometric growth reads as travelling through the arch at an accelerating pace.
        const k = Math.pow(growth, easeIn(t));
        const w = w0 * k;
        const h = h0 * k;
        const d = archPath(cx - w / 2, cy - h / 2, w, h, 1);
        curtain.style.clipPath = `path(evenodd, "M-8 -8H${vw + 8}V${vh + 8}H-8Z${d}")`;
        // Fallback where path() clipping is unsupported: the curtain fades at the very end.
        curtain.style.opacity = String(1 - smooth((t - 0.85) / 0.15));
        trace.setAttribute("d", d);
        trace.style.opacity = String(1 - smooth((t - 0.45) / 0.45));
        vessel.style.transform = `scale(${k})`;
        vessel.style.opacity = String(1 - smooth(t / 0.36));
        if (t < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };

    const finish = () => {
      if (cancelled || finished) return;
      finished = true;
      seen = true;
      try {
        sessionStorage.setItem(SESSION_KEY, "1");
      } catch {
        /* private mode — ignore */
      }
      endWarmUp();
      setPhase("exit");
      // Let first-screen choreography (hero, page headers) start while the arch opens.
      root.setAttribute(LOADER_OPENING_ATTR, "");
      window.dispatchEvent(new Event(LOADER_EXIT_EVENT));
      if (!reduced) openArch();
      timers.push(
        window.setTimeout(
          () => {
            if (cancelled) return;
            root.setAttribute(SEEN_ATTR, "");
            root.removeAttribute(LOADER_OPENING_ATTR);
            setPhase("done");
          },
          reduced ? REDUCED_EXIT_MS : EXIT_MS,
        ),
      );
    };

    /** Fill the vessel to the brim, then open. */
    let filling = false;
    const fillAndOpen = () => {
      if (cancelled || filling) return;
      filling = true;
      setPhase("full");
      raise(1, FILL_MS);
      timers.push(window.setTimeout(finish, reduced ? 0 : FILL_MS));
    };

    // The page would scroll unseen under the screen (Lenis leaves this element alone: data-lenis-prevent).
    const screen = screenRef.current;
    const holdScroll = (event: Event) => {
      if (!finished && event.cancelable) event.preventDefault();
    };
    screen?.addEventListener("wheel", holdScroll, { passive: false });
    screen?.addEventListener("touchmove", holdScroll, { passive: false });

    void pageReady((done) => {
      if (cancelled || filling) return;
      const to = LEVEL_START + (LEVEL_WAITING - LEVEL_START) * done;
      if (to - level >= 0.05) raise(to, RISE_MS);
    }, () => cancelled || filling).then(() => {
      if (cancelled) return;
      // performance.now() counts from the start of the navigation, when the loader first painted.
      timers.push(window.setTimeout(fillAndOpen, Math.max((reduced ? 0 : MIN_MS - FILL_MS) - performance.now(), 0)));
    });
    timers.push(window.setTimeout(fillAndOpen, Math.max(LOADER_CAP_MS - FILL_MS - performance.now(), 0)));

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      timers.forEach((id) => window.clearTimeout(id));
      screen?.removeEventListener("wheel", holdScroll);
      screen?.removeEventListener("touchmove", holdScroll);
    };
  }, []);

  if (phase === "done") return null;

  return (
    <div
      ref={screenRef}
      aria-hidden="true"
      data-page-loader
      data-lenis-prevent
      data-phase={phase}
      className={cn("molten-loader fixed inset-0 z-[100]", phase === "exit" && "pointer-events-none")}
    >
      {/* The plum screen. During the exit an arch-shaped hole is cut into it (clip-path, evenodd). */}
      <div ref={curtainRef} className="molten-loader__curtain absolute inset-0" />

      {/* Gold hairline riding the edge of the opening arch. */}
      <svg className="molten-loader__trace absolute inset-0 h-full w-full" focusable="false">
        <path ref={traceRef} />
      </svg>

      <div className="absolute inset-0 flex items-center justify-center">
        <div ref={vesselRef} className="molten-loader__vessel relative">
          <div className="molten-loader__glow absolute" />

          {/* Everything inside the arch. */}
          <div className="molten-loader__body absolute inset-0" style={{ clipPath: "url(#molten-loader-arch)" }}>
            <div className="molten-loader__mark absolute">
              <BrandMark priority />
            </div>
            {/* The level rises (outer moves up) while its content stays put (inner moves down). */}
            <div ref={fillRef} className="molten-loader__fill absolute overflow-hidden">
              <div ref={fillInnerRef} className="molten-loader__fill-inner absolute">
                <MoltenGold
                  tone="bright"
                  interactive={false}
                  speed={2.2}
                  intensity={0.7}
                  scale={1.35}
                  paused={phase === "exit"}
                />
                {/* The monogram, cut into the gold as plum once the level passes it. */}
                <div className="molten-loader__mark molten-loader__mark--cut absolute" />
                <div className="molten-loader__sweep absolute inset-0" />
              </div>
              <div className="molten-loader__meniscus absolute inset-x-0 top-0" />
            </div>
          </div>

          {/* The gold outline draws upward from the base (a rising reveal, compositor-only so it
              keeps moving while the page hydrates); a hot band rides the reveal's edge. */}
          {(["line", "spark"] as const).map((kind) => (
            <div key={kind} className={`molten-loader__draw molten-loader__draw--${kind} absolute`}>
              <div className="molten-loader__draw-inner absolute inset-0">
                <svg className="absolute inset-0 h-full w-full overflow-visible" viewBox={OUTLINE_VIEWBOX} focusable="false">
                  <path d={OUTLINE_OUTER} className="molten-loader__line molten-loader__line--outer" />
                  <path d={OUTLINE} className="molten-loader__line" />
                </svg>
              </div>
            </div>
          ))}

          <svg width="0" height="0" className="absolute" focusable="false">
            <clipPath id="molten-loader-arch" clipPathUnits="objectBoundingBox">
              <path d={ARCH_UNIT} />
            </clipPath>
          </svg>
        </div>
      </div>

      <noscript>
        <style>{`[data-page-loader]{display:none!important}`}</style>
      </noscript>
    </div>
  );
}
