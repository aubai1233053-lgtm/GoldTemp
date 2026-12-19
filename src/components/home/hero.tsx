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
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { HeroArch } from "@/components/home/hero-arch";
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
const noSubscription = () => () => {};
function subscribeReducedMotion(onChange: () => void) {
  const query = window.matchMedia(REDUCED_MOTION);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** False on the server and while hydrating, true from the first client render after it. */
function useHydrated() {
  return useSyncExternalStore(noSubscription, () => true, () => false);
}

/** The visitor's reduced-motion preference, live (false on the server). */
function useReducedMotionPreference() {
  return useSyncExternalStore(subscribeReducedMotion, () => window.matchMedia(REDUCED_MOTION).matches, () => false);
}

/** When the intro loader was up, let its arch open a little before the hero starts. */
const AFTER_LOADER = 0.28;
/** Seconds from the start of the entrance (DESIGN.md: pour → unveil → rise → follow). */
const TITLE_AT = 0.5;

const headlineClass = "display hero-title";

/**
 * The homepage's first screen, always on the dark plum field. A live molten-gold field (the pointer is a
 * lamp over the metal) behind a plum veil; the hero photograph in a tall pointed arch on the end side
 * whose gold line draws itself; the headline rising word by word with its emphasis in molten gold; the
 * description and two calls to action. The section is pinned for one screen of scrolling while the arch
 * widens into a full-bleed photograph (hero-arch.tsx), then the page moves on.
 */
export function Hero({ title, description, image, imageAlt, exploreHref, whatsappHref }: HeroProps) {
  const { t } = useI18n();
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  // Read once on the client (the server value is never rendered: see `base`).
  const [loaderWasUp] = useState(() => typeof document !== "undefined" && !isLoaderGone());
  const [fieldPaused, setFieldPaused] = useState(false);
  const hydrated = useHydrated();
  const reduce = useReducedMotionPreference();
  const gate = useLoaderGate();
  const fine = useFinePointer();
  const lenis = useLenis();

  // Hold the entrance from hydration until the loader opens; reduced motion shows it all at once.
  const motionOK = hydrated && !reduce;
  const stage: Stage = !hydrated ? "ssr" : reduce || gate ? "in" : "wait";
  const base = gate && loaderWasUp ? AFTER_LOADER : 0;

  // Scroll moment: progress through the pin (the stage is sticky for one screen).
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end end"] });
  const copyOpacity = useTransform(scrollYProgress, [0, 0.3], [1, 0]);
  const copyY = useTransform(scrollYProgress, [0, 0.45], [0, -84]);
  const copyEvents = useTransform(copyOpacity, (o) => (o < 0.1 ? "none" : "auto"));
  const fieldOpacity = useTransform(scrollYProgress, [0.04, 0.85], [1, 0.45]);
  const cueOpacity = useTransform(scrollYProgress, [0, 0.06], [1, 0]);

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
        />

        <motion.div
          className="hero-copy"
          style={motionOK ? { opacity: copyOpacity, y: copyY, pointerEvents: copyEvents } : undefined}
          onFocusCapture={onCopyFocus}
        >
          <div className="hero-title-wrap">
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
          </div>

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
      const first = mx.get() < -9000;
      mx.set(cx - r.left);
      my.set(cy - r.top);
      if (first) {
        x.jump(cx - r.left);
        y.jump(cy - r.top);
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
