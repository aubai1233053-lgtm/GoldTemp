"use client";

import { ArrowRight } from "lucide-react";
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
import { useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type FocusEvent } from "react";
import { HeroArch } from "@/components/home/hero-arch";
import { WhatsAppIcon } from "@/components/icons/brand-icons";
import { useFinePointer } from "@/components/motion/gold-cursor";
import { Magnetic } from "@/components/motion/magnetic";
import { MoltenGold } from "@/components/motion/molten-gold";
import { SplitReveal } from "@/components/motion/split-reveal";
import { useI18n } from "@/components/providers";
import { useLoaderGate } from "@/components/site/loader-gate";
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

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
/** Set on <html> by the site chrome while the mobile menu (and its own molten room) covers the page. */
const MENU_OPEN_ATTR = "data-menu-open";
const noSubscription = () => () => {};
const subscribeReducedMotion = (onChange: () => void) => {
  const list = window.matchMedia(REDUCED_MOTION);
  list.addEventListener("change", onChange);
  return () => list.removeEventListener("change", onChange);
};

/** False on the server and while hydrating, true from the first client render after it. */
function useHydrated() {
  return useSyncExternalStore(noSubscription, () => true, () => false);
}

/** The visitor's reduced-motion preference, live (false on the server). */
function useReducedMotionPreference() {
  return useSyncExternalStore(subscribeReducedMotion, () => window.matchMedia(REDUCED_MOTION).matches, () => false);
}

/** True while the mobile menu covers the page (the hero's molten field then stops pouring). */
function useMenuOpen() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setOpen(root.hasAttribute(MENU_OPEN_ATTR));
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: [MENU_OPEN_ATTR] });
    return () => observer.disconnect();
  }, []);
  return open;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
/**
 * Scroll progress → how far the headline has travelled into its title-card place. Same shape as the
 * arch's opening (hero-arch.tsx), so type and window move as one.
 */
function cardProgress(p: number) {
  const t = clamp01((p - 0.04) / 0.8);
  return 0.4 * t + 0.6 * t * t * (3 - 2 * t);
}

const headlineClass = "display hero-title";
/** The copy wrappers' style when no scroll-driven motion applies to them. */
const RESTING = { opacity: 1, y: 0, pointerEvents: "auto" } as const;

/**
 * The homepage's first screen, always on the dark plum field. A live molten-gold field (the pointer is a
 * lamp over the metal); the hero photograph in a tall pointed arch on the end side whose gold line draws
 * itself; the headline rising word by word with its emphasis in molten gold; the description and two
 * calls to action. The entrance is CSS from the first paint (hero.css), so nothing waits for hydration.
 * The section is pinned for one screen of scrolling while the arch opens into a monumental niche on its
 * own side (hero-arch.tsx), the photograph moving in on the piece, and the headline shrinks into the
 * bottom corner of the start side as its title card; then the page moves on.
 */
export function Hero({ title, description, image, imageAlt, exploreHref, whatsappHref }: HeroProps) {
  const { t, dir } = useI18n();
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const titleWrapRef = useRef<HTMLDivElement>(null);
  const [ctaHidden, setCtaHidden] = useState(false);
  const [forceShow, setForceShow] = useState(false);
  const hydrated = useHydrated();
  const reduce = useReducedMotionPreference();
  const gate = useLoaderGate();
  const fine = useFinePointer();
  const menuOpen = useMenuOpen();

  const motionOK = hydrated && !reduce;
  // The headline stays through the pin and settles into the bottom corner of the start side like a
  // title card (the arch opens on the other side); the description and calls to action step aside.
  const titleCard = motionOK;
  /** The title card lands on the start side: left in English, right in Arabic. */
  const cardStart = dir === "rtl" ? "right" : "left";

  // Scroll moment: progress through the pin (the stage is sticky for one screen).
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end end"] });
  const followOpacity = useTransform(scrollYProgress, [0, 0.2], [1, 0]);
  const followY = useTransform(scrollYProgress, [0, 0.3], [0, -56]);
  const followEvents = useTransform(followOpacity, (o) => (o < 0.1 ? "none" : "auto"));
  // The field stays lit around the opened arch: the gold never leaves the screen.
  const fieldOpacity = useTransform(scrollYProgress, [0.04, 0.85], [1, 0.82]);
  const cueOpacity = useTransform(scrollYProgress, [0, 0.06], [1, 0]);

  // Title card: the headline lands in the bottom corner of the start side, smaller. Measured in px; the
  // transform origin is the wrap's bottom corner on that side (originX / originY below).
  const cardDx = useMotionValue(0);
  const cardDy = useMotionValue(0);
  const cardScale = useMotionValue(1);
  /** Distance from the wrap's origin corner to the text's edge on that side (px, signed). */
  const cardInset = useMotionValue(0);
  const titleX = useTransform(
    [scrollYProgress, cardDx, cardScale, cardInset],
    ([p, dx, s, inset]: number[]) => {
      const c = cardProgress(p);
      // The scale pulls the text's edge towards the origin by (1 − scale) × inset: hand that back, so
      // the edge travels in a straight line to its goal.
      return c * dx + c * (1 - s) * inset;
    },
  );
  const titleY = useTransform([scrollYProgress, cardDy], ([p, dy]: number[]) => cardProgress(p) * dy);
  const titleScale = useTransform([scrollYProgress, cardScale], ([p, s]: number[]) => 1 - cardProgress(p) * (1 - s));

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
      if (cardStart === "left") {
        const goal = Number.parseFloat(cs.paddingLeft) || 0;
        cardDx.set(goal - (wrapX + left));
        cardInset.set(left);
      } else {
        const goal = W - (Number.parseFloat(cs.paddingRight) || 0);
        cardDx.set(goal - (wrapX + right));
        cardInset.set(right - wrapW);
      }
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
    };
  }, [titleCard, cardStart, cardDx, cardDy, cardScale, cardInset]);

  // Faded out, the calls to action leave the tab order: Shift+Tab from the next section goes to the
  // header instead of to an invisible button (they stay in the accessibility tree and on the page).
  useMotionValueEvent(followOpacity, "change", (o) => {
    const hidden = o < 0.1;
    setCtaHidden((was) => (was === hidden ? was : hidden));
  });
  const ctasOut = titleCard && ctaHidden && !forceShow;

  /** Focus that still lands on a faded call to action (a screen reader, a script) shows it in place. */
  const onFollowFocus = () => {
    if (titleCard && ctaHidden) setForceShow(true);
  };
  const onFollowBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setForceShow(false);
  };

  const delay = (s: number) => ({ "--hero-d": `${s}s` }) as CSSProperties;

  return (
    <section ref={sectionRef} aria-labelledby="hero-title" className="hero" data-hero>
      <div ref={stageRef} className="hero-stage">
        <motion.div aria-hidden="true" className="hero-field-dim" style={motionOK ? { opacity: fieldOpacity } : undefined}>
          <div className="hero-field" data-reveal="">
            {/* Under the intro loader: one frame (which the loader waits for), then it flows once uncovered. */}
            <MoltenGold tone="dark" intensity={0.36} speed={0.55} paused={menuOpen || !gate} />
          </div>
          <div className="hero-veil" />
        </motion.div>

        <HeroArch image={image} alt={imageAlt} progress={scrollYProgress} live={motionOK} paused={menuOpen || !gate} />

        <div ref={copyRef} className="hero-copy">
          <motion.div
            ref={titleWrapRef}
            className="hero-title-wrap"
            data-card={titleCard || undefined}
            style={
              titleCard
                ? { x: titleX, y: titleY, scale: titleScale, originX: cardStart === "left" ? 0 : 1, originY: 1 }
                : undefined
            }
          >
            <span className="hero-signature">{t.brand.name} · {t.brand.location}</span>
            <SplitReveal as="h1" id="hero-title" text={title} trigger="load" delay={0.6} stagger={0.085} duration={1.1} className={headlineClass} />
            {fine && gate && <HeroSpecular text={title} />}
          </motion.div>

          <motion.div
            className="hero-follow"
            // Neutral values (not undefined) when the scroll fade is off: switching modes mid-pin would
            // otherwise leave the last opacity / pointer-events written by Motion on the element.
            style={titleCard && !forceShow ? { opacity: followOpacity, y: followY, pointerEvents: followEvents } : RESTING}
            onFocusCapture={onFollowFocus}
            onBlurCapture={onFollowBlur}
          >
            <p className="hero-desc hero-in" data-reveal="" style={delay(0.72)}>
              {description}
            </p>

            <div className="hero-ctas hero-in" data-reveal="" style={delay(0.84)}>
              <Magnetic className="hero-magnet inline-flex" strength={0.15}>
                <Link href={exploreHref} className="btn btn-gold hero-cta" tabIndex={ctasOut ? -1 : undefined}>
                  <span>{t.hero.explore}</span>
                  <ArrowRight aria-hidden="true" className="flip-rtl size-4" strokeWidth={1.5} />
                </Link>
              </Magnetic>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-outline hero-cta hero-cta-chat"
                tabIndex={ctasOut ? -1 : undefined}
              >
                <WhatsAppIcon size={17} />
                <span>{t.nav.whatsapp}</span>
              </a>
            </div>
          </motion.div>
        </div>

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
 * with motion allowed only; mounted once the page is uncovered, it fades in after the entrance.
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
