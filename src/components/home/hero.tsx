"use client";

import { ArrowRight } from "lucide-react";
import { useLenis } from "lenis/react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { FOCAL, HeroArch } from "@/components/home/hero-arch";
import { WhatsAppIcon } from "@/components/icons/brand-icons";
import { useFinePointer } from "@/components/motion/gold-cursor";
import { Magnetic } from "@/components/motion/magnetic";
import { MoltenGold } from "@/components/motion/molten-gold";
import { SplitReveal } from "@/components/motion/split-reveal";
import { useI18n } from "@/components/providers";
import { isLoaderGone, useLoaderGate } from "@/components/site/loader-gate";
import type { StoredImage } from "@/lib/types";

type HeroProps = {
  title: string;
  description: string;
  image: StoredImage | null;
  imageAlt: string;
  /** Primary call to action: the collections page. */
  exploreHref: string;
  /** Secondary call to action: WhatsApp chat with the store (pre-filled message). */
  whatsappHref: string;
};

/**
 * Entrance state, mirrored on the section as data-stage for hero.css:
 * "ssr" server HTML (hidden for the entrance, CSS failsafe armed, visible without JavaScript),
 * "wait" hydrated and holding while the intro loader covers the page, "in" playing / played.
 */
type Stage = "ssr" | "wait" | "in";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
/** The side-by-side layout (keep in sync with the "wide" media query in hero.css). */
const WIDE_LAYOUT = "(min-width: 64rem), (min-width: 40rem) and (min-aspect-ratio: 5/4)";
const noSubscription = () => () => {};
function subscribeQuery(query: string) {
  return (onChange: () => void) => {
    const list = window.matchMedia(query);
    list.addEventListener("change", onChange);
    return () => list.removeEventListener("change", onChange);
  };
}
const subscribeReducedMotion = subscribeQuery(REDUCED_MOTION);
const subscribeWide = subscribeQuery(WIDE_LAYOUT);

/** False on the server and while hydrating, true from the first client render after it. */
function useHydrated() {
  return useSyncExternalStore(noSubscription, () => true, () => false);
}

/** The visitor's reduced-motion preference, live (false on the server). */
function useReducedMotionPreference() {
  return useSyncExternalStore(subscribeReducedMotion, () => window.matchMedia(REDUCED_MOTION).matches, () => false);
}

/** True in the side-by-side layout, live (false on the server). */
function useWideLayout() {
  return useSyncExternalStore(subscribeWide, () => window.matchMedia(WIDE_LAYOUT).matches, () => false);
}

/**
 * Read during the hydrating render, while the DOM is still the server HTML: true when the hero's CSS
 * failsafe (hero.css, 4s) has already shown everything because hydration was slow. The hero then stays
 * as it is instead of hiding again to replay its entrance.
 */
function failsafeAlreadyFired() {
  if (typeof document === "undefined") return false;
  const probe = document.querySelector('[data-hero][data-stage="ssr"] .hero-desc');
  return !!probe && getComputedStyle(probe).opacity !== "0";
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/** The photo's empty side, where the title card lands: away from the piece, in either direction. */
const CARD_SIDE: "left" | "right" = FOCAL.x >= 0.5 ? "left" : "right";
/**
 * Scroll progress → how far the headline has travelled into its title-card place. Same shape as the
 * arch's opening (hero-arch.tsx), so type and window move as one.
 */
function cardProgress(p: number) {
  const t = clamp01((p - 0.04) / 0.8);
  return 0.4 * t + 0.6 * t * t * (3 - 2 * t);
}
const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
/** Crossing mode: the headline is out of sight from here on, and jumps to its corner. */
const CROSS_AT = 0.42;
/** Crossing mode: the title card fading back in, in its corner. */
const cardReturn = (p: number) => smoothstep(0.56, 0.84, p);
/** How far the headline is along its way to the corner (crossing mode: there or not, while unseen). */
const cardTravel = (p: number, cross: number) => (cross ? (p < CROSS_AT ? 0 : 1) : cardProgress(p));

/** When the intro loader was up, let its arch open a little before the hero starts. */
const AFTER_LOADER = 0.28;
/** Seconds from the start of the entrance (DESIGN.md: pour → unveil → rise → follow). */
const TITLE_AT = 0.5;

const headlineClass = "display hero-title";
/** The copy wrappers' style when no scroll-driven motion applies to them. */
const RESTING = { opacity: 1, y: 0, pointerEvents: "auto" } as const;

/**
 * The homepage's first screen, always on the dark plum field. A live molten-gold field (the pointer is a
 * lamp over the metal) behind a plum veil; the hero photograph in a tall pointed arch on the end side
 * whose gold line draws itself; the headline rising word by word with its emphasis in molten gold; the
 * description and two calls to action. The section is pinned for one screen of scrolling while the arch
 * widens into a full-bleed photograph (hero-arch.tsx) and, on wide screens, the headline shrinks into
 * the photograph's bottom corner as its title card; then the page moves on.
 */
export function Hero({ title, description, image, imageAlt, exploreHref, whatsappHref }: HeroProps) {
  const { t } = useI18n();
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const titleWrapRef = useRef<HTMLDivElement>(null);
  // Read once on the client (the server value is never rendered: see `base`).
  const [loaderWasUp] = useState(() => typeof document !== "undefined" && !isLoaderGone());
  const [failsafeShown] = useState(failsafeAlreadyFired);
  const [fieldPaused, setFieldPaused] = useState(false);
  const [titleRising, setTitleRising] = useState(false);
  const hydrated = useHydrated();
  const reduce = useReducedMotionPreference();
  const wide = useWideLayout();
  const gate = useLoaderGate();
  const fine = useFinePointer();
  const lenis = useLenis();

  // Hold the entrance from hydration until the loader opens; reduced motion shows it all at once.
  const motionOK = hydrated && !reduce;
  const stage: Stage = !hydrated ? "ssr" : reduce || gate ? "in" : "wait";
  const base = gate && loaderWasUp ? AFTER_LOADER : 0;
  // Only after hydration: the server HTML never carries it (no hydration mismatch).
  const late = hydrated && failsafeShown;
  // Wide screens: the headline stays through the pin and settles into the bottom corner of the
  // full-bleed photograph like a title card. Stacked (phones): the photo fills a portrait screen with
  // the piece, so the whole copy steps aside.
  const titleCard = motionOK && wide;

  // Scroll moment: progress through the pin (the stage is sticky for one screen).
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end end"] });
  const copyOpacity = useTransform(scrollYProgress, [0, 0.3], [1, 0]);
  const copyY = useTransform(scrollYProgress, [0, 0.45], [0, -84]);
  const copyEvents = useTransform(copyOpacity, (o) => (o < 0.1 ? "none" : "auto"));
  const followOpacity = useTransform(scrollYProgress, [0, 0.2], [1, 0]);
  const followY = useTransform(scrollYProgress, [0, 0.3], [0, -56]);
  const followEvents = useTransform(followOpacity, (o) => (o < 0.1 ? "none" : "auto"));
  const fieldOpacity = useTransform(scrollYProgress, [0.04, 0.85], [1, 0.45]);
  const cueOpacity = useTransform(scrollYProgress, [0, 0.06], [1, 0]);

  // Title card: the headline lands in the bottom corner on the photo's empty side (away from the piece,
  // whatever the reading direction), smaller. Measured in px; the transform origin is the wrap's
  // bottom corner on that side (originX / originY below).
  const cardDx = useMotionValue(0);
  const cardDy = useMotionValue(0);
  const cardScale = useMotionValue(1);
  /** Distance from the wrap's origin corner to the text's edge on that side (px, signed). */
  const cardInset = useMotionValue(0);
  /** 1 when the corner is across the screen (the headline would slide over the piece): dissolve and re-form. */
  const cardCross = useMotionValue(0);
  const titleX = useTransform(
    [scrollYProgress, cardDx, cardScale, cardInset, cardCross],
    ([p, dx, s, inset, cross]: number[]) => {
      const c = cardTravel(p, cross);
      // The scale pulls the text's edge towards the origin by (1 − scale) × inset: hand that back, so
      // the edge travels in a straight line to its goal.
      return c * dx + c * (1 - s) * inset;
    },
  );
  const titleY = useTransform([scrollYProgress, cardDy, cardCross], ([p, dy, cross]: number[]) => {
    // Re-forming in its corner, the title rises the last few pixels into place.
    const rise = cross && p >= CROSS_AT ? (1 - cardReturn(p)) * 26 : 0;
    return cardTravel(p, cross) * dy + rise;
  });
  const titleScale = useTransform(
    [scrollYProgress, cardScale, cardCross],
    ([p, s, cross]: number[]) => 1 - cardTravel(p, cross) * (1 - s),
  );
  const titleOpacity = useTransform([scrollYProgress, cardCross], ([p, cross]: number[]) =>
    !cross ? 1 : p < CROSS_AT ? 1 - smoothstep(0.03, 0.26, p) : cardReturn(p),
  );

  useLayoutEffect(() => {
    if (!titleCard) return;
    const stageEl = stageRef.current;
    const copy = copyRef.current;
    const wrap = titleWrapRef.current;
    const title = wrap?.querySelector("h1");
    if (!stageEl || !copy || !wrap || !title) return;
    const measure = () => {
      // Offsets ignore transforms, so this is the resting layout even mid-pin.
      const H = stageEl.clientHeight;
      const W = stageEl.clientWidth;
      if (H < 2 || W < 2) return;
      const cs = getComputedStyle(stageEl);
      const wrapX = copy.offsetLeft + wrap.offsetLeft;
      const wrapW = wrap.offsetWidth;
      const bottom = copy.offsetTop + wrap.offsetTop + wrap.offsetHeight;
      // The text's own horizontal extent inside the wrap (the h1 block can be wider than its lines).
      let left = Number.POSITIVE_INFINITY;
      let right = Number.NEGATIVE_INFINITY;
      for (const word of title.querySelectorAll<HTMLElement>(".sr-word")) {
        left = Math.min(left, word.offsetLeft);
        right = Math.max(right, word.offsetLeft + word.offsetWidth);
      }
      if (!Number.isFinite(left)) {
        left = 0;
        right = wrapW;
      }
      let dx: number;
      if (CARD_SIDE === "left") {
        const goal = Number.parseFloat(cs.paddingLeft) || 0;
        dx = goal - (wrapX + left);
        cardInset.set(left);
      } else {
        const goal = W - (Number.parseFloat(cs.paddingRight) || 0);
        dx = goal - (wrapX + right);
        cardInset.set(right - wrapW);
      }
      cardDx.set(dx);
      // Already on that side (Latin, with the piece on the right): one continuous move. Otherwise the
      // way to the corner runs across the piece itself.
      cardCross.set(Math.abs(dx) > W * 0.2 ? 1 : 0);
      // Keep clear of a mobile toolbar (the stage is the large viewport).
      const bar = Math.max(0, H - window.innerHeight);
      const target = H - bar - Math.max(28, H * 0.065);
      const fontSize = Number.parseFloat(getComputedStyle(title).fontSize) || 1;
      const endSize = Math.min(Math.max(W * 0.04, 34), 66);
      cardDy.set(Math.max(0, target - bottom));
      cardScale.set(Math.min(1, endSize / fontSize));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(stageEl);
    ro.observe(wrap);
    return () => {
      ro.disconnect();
      cardDx.set(0);
      cardDy.set(0);
      cardScale.set(1);
      cardInset.set(0);
      cardCross.set(0);
    };
  }, [titleCard, cardDx, cardDy, cardScale, cardInset, cardCross]);

  // The headline's words start rising only once the web fonts are ready (SplitReveal waits up to a
  // second for them). The description, calls to action and cue follow the words, not the clock, so
  // they never arrive before the headline. Their delays count from the same moment as the words'.
  useEffect(() => {
    if (stage !== "in" || titleRising) return;
    const h1 = titleWrapRef.current?.querySelector("h1");
    let raf = 0;
    const check = () => {
      if (!h1 || h1.getAttribute("data-split") === "in") setTitleRising(true);
    };
    raf = requestAnimationFrame(check);
    const observer = h1 ? new MutationObserver(check) : undefined;
    if (h1) observer?.observe(h1, { attributes: true, attributeFilter: ["data-split"] });
    const fallback = window.setTimeout(() => setTitleRising(true), 1800);
    return () => {
      cancelAnimationFrame(raf);
      observer?.disconnect();
      window.clearTimeout(fallback);
    };
  }, [stage, titleRising]);

  useMotionValueEvent(scrollYProgress, "change", (p) => {
    // The photo covers the field at the end of the pin: stop pouring gold nobody can see.
    const paused = p > 0.97;
    setFieldPaused((was) => (was === paused ? was : paused));
  });

  /** Keyboard focus on a faded call to action brings the hero back to its first frame. */
  const onCopyFocus = () => {
    const section = sectionRef.current;
    if (!motionOK || !section || scrollYProgress.get() < 0.12) return;
    const top = section.getBoundingClientRect().top + window.scrollY;
    if (lenis) lenis.scrollTo(top, { duration: 0.8 });
    else window.scrollTo({ top, behavior: "smooth" });
  };

  const delay = (s: number) => ({ "--hero-d": `${s}s` }) as CSSProperties;

  return (
    <section
      ref={sectionRef}
      aria-labelledby="hero-title"
      className="hero"
      data-hero
      data-stage={stage}
      data-follow={titleRising || late ? "" : undefined}
      data-late={late ? "" : undefined}
      style={{ "--hero-base": `${base}s` } as CSSProperties}
    >
      <div ref={stageRef} className="hero-stage">
        <motion.div aria-hidden="true" className="hero-field-dim" style={motionOK ? { opacity: fieldOpacity } : undefined}>
          <div className="hero-field" data-reveal="">
            <MoltenGold tone="dark" intensity={0.55} speed={0.85} paused={fieldPaused} />
          </div>
          <div className="hero-veil" />
        </motion.div>

        <HeroArch
          image={image}
          alt={imageAlt}
          stageRef={stageRef}
          progress={scrollYProgress}
          live={motionOK}
          entrance={stage}
          delay={base}
          instant={failsafeShown}
        />

        <motion.div
          ref={copyRef}
          className="hero-copy"
          // Neutral values (not undefined) when the scroll fade is off: switching layouts mid-pin would
          // otherwise leave the last opacity / pointer-events written by Motion on the element.
          style={motionOK && !titleCard ? { opacity: copyOpacity, y: copyY, pointerEvents: copyEvents } : RESTING}
          onFocusCapture={onCopyFocus}
        >
          <motion.div
            ref={titleWrapRef}
            className="hero-title-wrap"
            data-card={titleCard || undefined}
            style={
              titleCard
                ? {
                    x: titleX,
                    y: titleY,
                    scale: titleScale,
                    opacity: titleOpacity,
                    originX: CARD_SIDE === "left" ? 0 : 1,
                    originY: 1,
                  }
                : undefined
            }
          >
            <SplitReveal
              as="h1"
              id="hero-title"
              text={title}
              trigger="load"
              delay={base + TITLE_AT}
              stagger={0.085}
              duration={1.1}
              className={headlineClass}
            />
            {fine && stage === "in" && <HeroSpecular text={title} />}
          </motion.div>

          <motion.div
            className="hero-follow"
            style={titleCard ? { opacity: followOpacity, y: followY, pointerEvents: followEvents } : RESTING}
          >
            <p className="hero-desc hero-in" data-reveal="" style={delay(1.02)}>
              {description}
            </p>

            <div className="hero-ctas hero-in" data-reveal="" style={delay(1.16)}>
              <Magnetic className="hero-magnet inline-flex" strength={0.32}>
                <Link href={exploreHref} className="btn btn-gold hero-cta">
                  <span>{t.hero.explore}</span>
                  <ArrowRight aria-hidden="true" className="flip-rtl size-4" strokeWidth={1.5} />
                </Link>
              </Magnetic>
              <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="btn btn-outline hero-cta hero-cta-chat">
                <WhatsAppIcon size={17} />
                <span>{t.nav.whatsapp}</span>
              </a>
            </div>
          </motion.div>
        </motion.div>

        <motion.div aria-hidden="true" className="hero-cue-wrap" style={motionOK ? { opacity: cueOpacity } : undefined}>
          <div className="hero-cue hero-in" data-reveal="" style={delay(1.5)}>
            <span className="hero-cue-label">{t.hero.scroll}</span>
            <span className="hero-cue-line">
              <span className="hero-cue-drop" />
            </span>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/**
 * Pointer-tracked light on the headline: an exact, decorative copy of it in warm molten light, masked to
 * a soft circle around the pointer — the same lamp that moves over the gold field behind. Fine pointers
 * with motion allowed only; mounted after the entrance.
 */
function HeroSpecular({ text }: { text: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const mx = useMotionValue(-9999);
  const my = useMotionValue(-9999);
  const x = useSpring(mx, { stiffness: 140, damping: 22, mass: 0.7 });
  const y = useSpring(my, { stiffness: 140, damping: 22, mass: 0.7 });
  const mask = useMotionTemplate`radial-gradient(circle var(--hero-spec-r) at ${x}px ${y}px, rgb(0 0 0 / 0.9), rgb(0 0 0 / 0.35) 45%, transparent 72%)`;

  useEffect(() => {
    let raf = 0;
    let cx = 0;
    let cy = 0;
    const apply = () => {
      raf = 0;
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      // The mask lives in the element's own (unscaled) space; the title card scales it down.
      const k = r.width > 0 ? el.offsetWidth / r.width : 1;
      const lx = (cx - r.left) * k;
      const ly = (cy - r.top) * k;
      const first = mx.get() < -9000;
      mx.set(lx);
      my.set(ly);
      if (first) {
        x.jump(lx);
        y.jump(ly);
      }
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      cx = e.clientX;
      cy = e.clientY;
      if (!raf) raf = requestAnimationFrame(apply);
    };
    const onLeave = (e: PointerEvent) => {
      if (e.relatedTarget) return;
      mx.set(-9999);
      my.set(-9999);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerout", onLeave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerout", onLeave);
    };
  }, [mx, my, x, y]);

  return (
    <motion.div ref={ref} aria-hidden="true" className="hero-spec" style={{ maskImage: mask, WebkitMaskImage: mask }}>
      <SplitReveal as="div" text={text} trigger="load" className={headlineClass} />
    </motion.div>
  );
}
