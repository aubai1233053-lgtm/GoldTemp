"use client";

import {
  animate,
  inView,
  motion,
  useComposedRefs,
  useMotionValue,
  useReducedMotionConfig,
  useScroll,
  useTransform,
  type AnimationPlaybackControls,
  type MotionValue,
} from "motion/react";
import Image, { type ImageProps } from "next/image";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type Ref,
  type RefObject,
} from "react";
import { cn } from "@/lib/utils";

/* ==========================================================================
   Geometry
   One source of truth for every arch on the site: the CSS masks in
   src/styles/motion-arch.css, the gold outline drawn here and archPath() are
   all built from these circles, so photo edge, hairline and hero clip match.
   ========================================================================== */

type Vec = readonly [x: number, y: number];

/** A circular arc: centre, radius, start and end angle (radians, y pointing down, a0 < a1). */
type Arc = { c: Vec; r: number; a0: number; a1: number };

/**
 * The left half of an arch on a frame one unit wide: from the springing point (0, rise) up the
 * haunch and the crown to the apex (0.5, 0). The right half is its mirror image.
 */
type ArchGeometry = { rise: number; haunch: Arc; crown: Arc };

export type ArchShape = "pointed" | "round";

/**
 * Four-centred (Abbasid / Persian) arch: a tight haunch arc centred on the springing line, then a
 * much flatter crown arc whose centre lies across the axis, so the two crowns meet in a soft point.
 * `apexAngle` is the slope of the crown at the apex in degrees (0 = round, 60 = gothic lancet).
 */
function fourCentredArch(rise: number, haunchRadius: number, apexAngle: number): ArchGeometry {
  const t = (apexAngle * Math.PI) / 180;
  const a = 0.5 - haunchRadius;
  // Crown radius: the crown circle passes through the apex with the given slope and is internally
  // tangent to the haunch circle (|c2 − c1| = r2 − r1).
  const r2 = (haunchRadius ** 2 - a * a - rise * rise) / (2 * (a * Math.sin(t) - rise * Math.cos(t) + haunchRadius));
  const c1: Vec = [haunchRadius, rise];
  const c2: Vec = [0.5 + r2 * Math.sin(t), r2 * Math.cos(t)];
  // The two arcs meet where the line through both centres crosses them.
  const len = Math.hypot(c1[0] - c2[0], c1[1] - c2[1]);
  const join: Vec = [c2[0] + (r2 * (c1[0] - c2[0])) / len, c2[1] + (r2 * (c1[1] - c2[1])) / len];
  return {
    rise,
    haunch: { c: c1, r: haunchRadius, a0: Math.PI, a1: Math.atan2(join[1] - c1[1], join[0] - c1[0]) + 2 * Math.PI },
    crown: { c: c2, r: r2, a0: Math.atan2(join[1] - c2[1], join[0] - c2[0]), a1: Math.atan2(-c2[1], 0.5 - c2[0]) },
  };
}

/** Semicircle, split at 45° so it has the same four-curve structure as the pointed arch. */
const ROUND_ARCH: ArchGeometry = {
  rise: 0.5,
  haunch: { c: [0.5, 0.5], r: 0.5, a0: Math.PI, a1: 1.25 * Math.PI },
  crown: { c: [0.5, 0.5], r: 0.5, a0: -0.75 * Math.PI, a1: -0.5 * Math.PI },
};

/** Rise 0.56 of the width, haunch radius 0.43, crowns meeting at 25°: elegant, not a lancet. */
const ARCHES: Record<ArchShape, ArchGeometry> = {
  pointed: fourCentredArch(0.56, 0.43, 25),
  round: ROUND_ARCH,
};

/** Height of the curved top as a fraction of the frame's width. */
export const ARCH_RISE: Record<ArchShape, number> = { pointed: ARCHES.pointed.rise, round: ARCHES.round.rise };

/**
 * How far a parallel line `d` outside the arch rises above its apex, per unit of `d` (1/cos of the
 * apex slope). Used to inset the photo under a gapped outline so the gap reads even all round.
 */
const APEX_LIFT: Record<ArchShape, number> = { pointed: 1 / Math.cos((25 * Math.PI) / 180), round: 1 };

/** The arch grown outward by `d` (frame-width units; negative shrinks it). Circles stay concentric. */
function offsetArch(g: ArchGeometry, d: number): ArchGeometry {
  if (d === 0) return g;
  const r = g.crown.r + d;
  return {
    rise: g.rise,
    haunch: { ...g.haunch, r: g.haunch.r + d },
    // The crown keeps its join angle; its end moves to where the bigger circle crosses the axis.
    crown: { ...g.crown, r, a1: -Math.acos((0.5 - g.crown.c[0]) / r) },
  };
}

/** Cubic Bézier control points (c1, c2, end) for an arc. Accurate to ~1e-5 for arcs under 90°. */
function arcToCubic({ c, r, a0, a1 }: Arc): [Vec, Vec, Vec] {
  const k = (4 / 3) * Math.tan((a1 - a0) / 4) * r;
  return [
    [c[0] + r * Math.cos(a0) - k * Math.sin(a0), c[1] + r * Math.sin(a0) + k * Math.cos(a0)],
    [c[0] + r * Math.cos(a1) + k * Math.sin(a1), c[1] + r * Math.sin(a1) - k * Math.cos(a1)],
    [c[0] + r * Math.cos(a1), c[1] + r * Math.sin(a1)],
  ];
}

/** Number for path data: rounded, never "-0" or exponent notation. */
function num(v: number, digits: number): string {
  const p = 10 ** digits;
  const r = Math.round(v * p) / p;
  return Object.is(r, -0) ? "0" : String(r);
}

/**
 * Path data for an arch: up the left side from `bottom`, over the apex, down to `bottom` on the right.
 * Always the same commands (M L C C C C L [Z]), so any two outputs can be interpolated.
 * `sx`/`sy` map frame-width units to the output space.
 */
function archPathData(
  g: ArchGeometry,
  sx: (x: number) => number,
  sy: (y: number) => number,
  bottom: number | null,
  close: boolean,
  digits = 4,
): string {
  const pt = (x: number, y: number) => `${num(sx(x), digits)},${num(sy(y), digits)}`;
  const p = (v: Vec) => pt(v[0], v[1]);
  const m = (v: Vec) => pt(1 - v[0], v[1]); // mirrored onto the right half
  const [h1, h2, h3] = arcToCubic(g.haunch);
  const [c1, c2, c3] = arcToCubic(g.crown);
  const spring: Vec = [g.haunch.c[0] - g.haunch.r, g.haunch.c[1]];
  const start = bottom === null ? `M${p(spring)}` : `M${num(sx(spring[0]), digits)},${num(bottom, digits)} L${p(spring)}`;
  const end = bottom === null ? "" : ` L${num(sx(1 - spring[0]), digits)},${num(bottom, digits)}`;
  return (
    `${start} C${p(h1)} ${p(h2)} ${p(h3)} C${p(c1)} ${p(c2)} ${p(c3)}` +
    ` C${m(c2)} ${m(c1)} ${m(h3)} C${m(h2)} ${m(h1)} ${m(spring)}${end}${close ? " Z" : ""}`
  );
}

/**
 * Arch path in objectBoundingBox units (0–1) for SVG <clipPath clipPathUnits="objectBoundingBox">.
 * flatten 0 = arch, 1 = plain rectangle; every value in between keeps the same commands, so it can be
 * tweened or driven by scroll. spring = height of the curved top as a fraction of the box height; the
 * default matches the CSS arch mask on a 3:4 frame (use archSpring(width, height) for other ratios).
 */
export function archPath(flatten = 0, spring = ARCH_RISE.pointed * 0.75, shape: ArchShape = "pointed"): string {
  const g = ARCHES[shape];
  const f = Math.min(1, Math.max(0, Number.isFinite(flatten) ? flatten : 0));
  const k = (Math.max(0, spring) / g.rise) * (1 - f);
  return archPathData(
    g,
    (x) => x,
    (y) => y * k,
    1,
    true,
  );
}

/** archPath's `spring` that matches the CSS arch mask on a frame of the given size. */
export function archSpring(width: number, height: number, shape: ArchShape = "pointed"): number {
  return height > 0 ? (ARCH_RISE[shape] * width) / height : 0;
}

/**
 * Mask path for the CSS classes (viewBox 0 0 100 1000: the arch, then straight sides to y = 1000).
 * Exported so the strings in motion-arch.css can be regenerated: archMaskPath("pointed").
 */
export function archMaskPath(shape: ArchShape = "pointed"): string {
  return archPathData(
    ARCHES[shape],
    (x) => x * 100,
    (y) => y * 100,
    1000,
    true,
    2,
  );
}

/** Server-rendered outline (viewBox 0 0 100 1000, slice): right without measuring, used until hydration. */
const STATIC_OUTLINE: Record<ArchShape, string> = {
  pointed: archPathData(ARCHES.pointed, (x) => x * 100, (y) => y * 100, 1000, false, 2),
  round: archPathData(ARCHES.round, (x) => x * 100, (y) => y * 100, 1000, false, 2),
};

/** Distance from the frame's top to the photo's apex when the outline stands `gap` px outside it. */
function photoTop(shape: ArchShape, gap: number): number {
  return gap > 0 ? 0.5 + (gap - 0.5) * APEX_LIFT[shape] : 0;
}

/**
 * The outline in pixels for a measured frame: the photo's arch offset to run `gap` px outside it (or
 * half a pixel inside its edge with no gap), so a 1px stroke lands on whole pixels and never clips.
 * Returns the path and the length of each half (bottom corner → apex) for the draw animation.
 */
function measuredOutline(shape: ArchShape, width: number, height: number, gap: number) {
  const inset = Math.max(0, gap);
  const w = width - 2 * inset;
  const g = offsetArch(ARCHES[shape], (inset > 0 ? inset - 0.5 : -0.5) / w);
  const top = photoTop(shape, inset);
  const sy = (y: number) => top + y * w;
  const springY = sy(g.rise);
  // On frames wider than the arch is tall, the sides vanish: start the stroke at the springing point.
  const side = height - springY;
  const d = archPathData(g, (x) => inset + x * w, sy, side > 0 ? height : null, false, 2);
  const curve = (g.haunch.r * (g.haunch.a1 - g.haunch.a0) + g.crown.r * (g.crown.a1 - g.crown.a0)) * w;
  return { d, half: Math.max(0, side) + curve };
}

/* ==========================================================================
   Motion constants (DESIGN.md: --ease-luxe for entrances)
   ========================================================================== */

const EASE_LUXE = [0.22, 1, 0.36, 1] as const;
const DRAW_DURATION = 1.4;
const UNVEIL_DURATION = 1.1;
const UNVEIL_AFTER = 0.22; // the line leads, the photo follows
const ZOOM_DURATION = 1.7;
const ZOOM_FROM = 1.14;
/** If the media has not loaded this long after the frame was cleared to open, open anyway. */
const LOAD_TIMEOUT = 1200;

/* ==========================================================================
   ArchFrame
   ========================================================================== */

export type ArchFrameProps = {
  /** The media (photo, video…). It moves with the reveal zoom and parallax, inside `.arch-media`. */
  children: ReactNode;
  /** Sizes the frame: an aspect ratio, a height, a width… (the frame itself is position: relative). */
  className?: string;
  /** Thin gold line tracing the arch. Default true. */
  outline?: boolean;
  /** How the arch opens: when scrolled into view, on mount, or never animated. Default "view". */
  reveal?: "view" | "load" | "none";
  /** Seconds before the reveal starts (stagger cards with it). */
  delay?: number;
  /** Image drift inside the frame while scrolling, as a fraction of the frame height (e.g. 0.08). */
  parallax?: number;
  shape?: ArchShape;
  /**
   * Distance in px between the outline and the photo, like the double line of a mihrab niche. The photo
   * is inset by this much at the sides and top (a little more at a pointed apex so the gap reads even);
   * outline and photo share the bottom edge. Default 0: the outline sits on the photo's edge.
   */
  gap?: number;
  /** Classes for the outline <svg>. Its stroke is currentColor: recolour it with text-*, fade it with opacity-*. */
  outlineClassName?: string;
  /** Content above the media inside the arch that does not move (gradients, captions, badges). */
  overlay?: ReactNode;
  /** Classes for the `.arch-media` wrapper around the media. */
  mediaClassName?: string;
  /** Classes for the masked window (the arch-shaped photo area). Its placeholder fill is --arch-fill. */
  windowClassName?: string;
  /** Aspect ratio of the frame, e.g. 0.75 or "3/4" (instead of an aspect-* class). */
  ratio?: number | string;
  /** Molten accents during the reveal: a hot tip on the drawing line, light on the rising edge. Default true. */
  gild?: boolean;
  /** Share of the frame that must be visible to start a "view" reveal (0–1). Default 0.15. */
  amount?: number;
  /**
   * For "view"/"load": a real hold. While false the arch stays closed, however long (e.g. until the intro
   * loader lifts: `ready={useLoaderGate()}`). Default true.
   */
  ready?: boolean;
  /**
   * For "view"/"load": the media has loaded (pass an image's onLoad/onError state; ArchImage does this
   * itself). Unlike `ready` this is a soft wait: once the frame is in view and `ready`, it opens after
   * 1.2s at most even if the media is still loading. Default true.
   */
  loaded?: boolean;
  /** Called once when the entrance starts (in view / mounted, ready, media loaded); `delay` counts from here. */
  onReveal?: () => void;
  style?: CSSProperties;
  id?: string;
  /** Ref to the root element (React 19 ref-as-prop). */
  ref?: Ref<HTMLDivElement>;
};

/**
 * Frame whose top is a pointed (or round) arch. The outline draws itself from both bottom corners up to
 * the apex while the photo unveils from the bottom and settles from a slight zoom. Size it with className
 * (aspect ratio or height). Without JavaScript, under reduced motion or with reveal="none" it is simply
 * there.
 */
export function ArchFrame({
  children,
  className,
  outline = true,
  reveal = "view",
  delay = 0,
  parallax = 0,
  shape = "pointed",
  gap = 0,
  outlineClassName,
  overlay,
  mediaClassName,
  windowClassName,
  ratio,
  gild = true,
  amount = 0.15,
  ready = true,
  loaded = true,
  onReveal,
  style,
  id,
  ref,
}: ArchFrameProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const setRootRef = useComposedRefs(rootRef, ref);
  const onRevealRef = useRef(onReveal);
  const svgRef = useRef<SVGSVGElement>(null);
  const lineRef = useRef<SVGPathElement>(null);
  const tipRef = useRef<SVGPathElement>(null);
  const reduce = useReducedMotionConfig();
  const reduceRef = useRef(reduce);
  const readyRef = useRef(ready);
  const loadedRef = useRef(loaded);
  /** Half the outline's length in px (bottom corner → apex), once measured. */
  const halfRef = useRef(0);

  const animated = reveal !== "none";
  const hasTip = outline && gild && animated;
  const inset = Math.max(0, gap);

  // Progress values 0 → 1. They start hidden for animated reveals, final otherwise — the same on the
  // server and on the first client render, so hydration never mismatches.
  const draw = useMotionValue(animated ? 0 : 1);
  const unveil = useMotionValue(animated ? 0 : 1);
  const zoom = useMotionValue(animated ? ZOOM_FROM : 1);
  const outlineOpacity = useMotionValue(animated ? 0 : 1);
  const clipPath = useTransform(unveil, (u) => (u >= 1 ? "none" : `inset(${num((1 - u) * 100, 3)}% 0 0 0)`));
  const gleamY = useTransform(unveil, (u) => `${num((1 - u) * 100, 3)}%`);
  const gleamOpacity = useTransform(unveil, [0, 0.12, 0.7, 1], [0, 1, 0.85, 0]);

  useEffect(() => {
    reduceRef.current = reduce;
    onRevealRef.current = onReveal;
  }, [reduce, onReveal]);

  /** Paint the draw progress onto the stroke (and the molten tip leading it). */
  const paintDraw = useCallback((t: number) => {
    const line = lineRef.current;
    const half = halfRef.current;
    if (!line || half <= 0) return;
    const tip = tipRef.current;
    if (t >= 1) {
      line.style.strokeDasharray = "none"; // whole path, clean mitred apex
      if (tip) tip.style.opacity = "0";
      return;
    }
    // Two dashes growing from both ends of one path ([a, gap, a]), meeting at the apex.
    const a = half * Math.max(0, t);
    const total = half * 2;
    line.style.strokeDasharray = `${num(a, 2)} ${num(total - 2 * a, 2)} ${num(a, 2)}`;
    if (tip) {
      const h = Math.min(a, Math.min(40, Math.max(14, half * 0.07)));
      tip.style.strokeDasharray = `0 ${num(a - h, 2)} ${num(h, 2)} ${num(total - 2 * a, 2)} ${num(h, 2)} ${num(a - h, 2)}`;
      // Bright while it runs, cooling as the two tips meet.
      tip.style.opacity = num(t < 0.82 ? Math.min(1, t * 12) : Math.max(0, (1 - t) / 0.18), 3);
    }
  }, []);

  // Measure the frame and redraw the outline in pixels whenever it resizes (no React state: hover
  // animations that change a frame's width would otherwise re-render it every frame).
  useLayoutEffect(() => {
    const root = rootRef.current;
    const svg = svgRef.current;
    if (!root || !svg || !outline) return;
    const update = (width: number, height: number) => {
      if (width - 2 * inset < 2 || height < 2) return;
      const { d, half } = measuredOutline(shape, width, height, inset);
      svg.setAttribute("viewBox", `0 0 ${num(width, 2)} ${num(height, 2)}`);
      lineRef.current?.setAttribute("d", d);
      tipRef.current?.setAttribute("d", d);
      halfRef.current = half;
      paintDraw(draw.get());
    };
    if (animated && reduceRef.current) draw.set(1);
    update(root.offsetWidth, root.offsetHeight);
    const ro = new ResizeObserver(([entry]) => {
      const box = entry.borderBoxSize?.[0];
      update(box ? box.inlineSize : root.offsetWidth, box ? box.blockSize : root.offsetHeight);
    });
    ro.observe(root);
    const unsubscribe = draw.on("change", paintDraw);
    return () => {
      ro.disconnect();
      unsubscribe();
    };
  }, [outline, shape, inset, animated, draw, paintDraw]);

  // Reveal: once in view (or on mount) and `ready` — then as soon as the media has loaded, or
  // LOAD_TIMEOUT later at most. `ready={false}` holds indefinitely; only the media wait times out.
  const tryPlayRef = useRef<() => void>(() => {});
  useEffect(() => {
    // Hydrated: cancel the CSS failsafe that opens the arch if scripts never run (motion-arch.css).
    rootRef.current?.removeAttribute("data-arch-pending");
    if (!animated) return;
    const root = rootRef.current;
    if (!root) return;
    let triggered = false;
    let timedOut = false;
    let played = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let controls: AnimationPlaybackControls[] = [];

    const finish = () => {
      draw.set(1);
      unveil.set(1);
      zoom.set(1);
      outlineOpacity.set(1);
    };

    const play = () => {
      played = true;
      clearTimeout(timer);
      onRevealRef.current?.();
      if (reduceRef.current) return finish();
      outlineOpacity.set(1);
      controls = [
        animate(draw, 1, { duration: DRAW_DURATION, ease: EASE_LUXE, delay }),
        animate(unveil, 1, { duration: UNVEIL_DURATION, ease: EASE_LUXE, delay: delay + UNVEIL_AFTER }),
        animate(zoom, 1, { duration: ZOOM_DURATION, ease: EASE_LUXE, delay: delay + UNVEIL_AFTER }),
      ];
    };

    const tryPlay = () => {
      if (played || !triggered || !readyRef.current) return;
      if (loadedRef.current || timedOut) return play();
      // Cleared to open but the media is still loading: give it a moment, not forever.
      timer ??= setTimeout(() => {
        timedOut = true;
        tryPlay();
      }, LOAD_TIMEOUT);
    };
    tryPlayRef.current = tryPlay;

    const trigger = () => {
      if (triggered) return;
      triggered = true;
      tryPlay();
    };

    // Reduced motion: no entrance at all — the photo is simply there.
    if (reduceRef.current) {
      played = true;
      finish();
      onRevealRef.current?.();
      return;
    }

    const stopInView = reveal === "load" ? undefined : inView(root, () => trigger(), { amount });
    if (reveal === "load") trigger();

    return () => {
      stopInView?.();
      clearTimeout(timer);
      controls.forEach((c) => c.stop());
      tryPlayRef.current = () => {};
    };
    // Plays once per mount; later prop changes do not replay the entrance.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    readyRef.current = ready;
    loadedRef.current = loaded;
    tryPlayRef.current();
  }, [ready, loaded]);

  const top = photoTop(shape, inset);
  const windowStyle = inset > 0 ? { top, left: inset, right: inset, clipPath } : { clipPath };

  return (
    <div
      ref={setRootRef}
      id={id}
      className={cn("arch-frame", className)}
      data-shape={shape}
      data-arch-pending={animated || undefined}
      style={ratio !== undefined ? { aspectRatio: String(ratio), ...style } : style}
    >
      <motion.div
        className={cn("arch-window", shape === "round" ? "arch-mask-round" : "arch-mask", windowClassName)}
        data-reveal={animated || undefined}
        style={windowStyle}
      >
        {parallax > 0 ? (
          <ParallaxLayer target={rootRef} parallax={parallax} zoom={zoom} animated={animated} className={mediaClassName}>
            {children}
          </ParallaxLayer>
        ) : (
          <motion.div className="arch-layer" data-reveal={animated || undefined} style={{ scale: zoom }}>
            <div className={cn("arch-media", mediaClassName)}>{children}</div>
          </motion.div>
        )}
        {gild && animated && (
          <motion.div aria-hidden="true" className="arch-gleam" style={{ y: gleamY, opacity: gleamOpacity }} />
        )}
        {overlay}
      </motion.div>

      {outline && (
        <motion.div aria-hidden="true" className="arch-outline" data-reveal={animated || undefined} style={{ opacity: outlineOpacity }}>
          <svg
            ref={svgRef}
            className={cn("arch-outline-svg", outlineClassName)}
            viewBox="0 0 100 1000"
            preserveAspectRatio="xMidYMin slice"
            focusable="false"
          >
            <path ref={lineRef} className="arch-outline-line" d={STATIC_OUTLINE[shape]} vectorEffect="non-scaling-stroke" />
            {hasTip && (
              <path
                ref={tipRef}
                className="arch-outline-tip"
                d={STATIC_OUTLINE[shape]}
                vectorEffect="non-scaling-stroke"
                style={{ opacity: 0 }}
              />
            )}
          </svg>
        </motion.div>
      )}
    </div>
  );
}

/** Media layer that drifts with scroll. Oversized by `parallax` top and bottom so no edge ever shows. */
function ParallaxLayer({
  target,
  parallax,
  zoom,
  animated,
  className,
  children,
}: {
  target: RefObject<HTMLDivElement | null>;
  parallax: number;
  zoom: MotionValue<number>;
  animated: boolean;
  className?: string;
  children: ReactNode;
}) {
  const p = Math.min(0.4, parallax);
  const { scrollYProgress } = useScroll({ target, offset: ["start end", "end start"] });
  const reduce = useReducedMotionConfig();
  // "0%" on the server and the first render; the real offset arrives with the first scroll reading.
  const y = useMotionValue("0%");

  useEffect(() => {
    // Travel ±p of the frame height, expressed in % of this layer's own (1 + 2p) height.
    const range = (p / (1 + 2 * p)) * 100;
    const update = (progress: number) => y.set(reduce ? "0%" : `${num((progress - 0.5) * 2 * range, 3)}%`);
    update(scrollYProgress.get());
    return scrollYProgress.on("change", update);
  }, [p, reduce, scrollYProgress, y]);

  return (
    <motion.div
      className="arch-layer"
      data-reveal={animated || undefined}
      style={{ y, scale: zoom, top: `${-p * 100}%`, bottom: `${-p * 100}%` }}
    >
      <div className={cn("arch-media", className)}>{children}</div>
    </motion.div>
  );
}

/* ==========================================================================
   ArchImage
   ========================================================================== */

export type ArchImageProps = Omit<ArchFrameProps, "children" | "overlay" | "loaded"> & {
  src: ImageProps["src"];
  alt: string;
  sizes: string;
  quality?: number;
  /** Preload as the page's LCP image (next/image `preload`). */
  preload?: boolean;
  /** Alias of `preload` (next/image deprecated `priority` in Next.js 16). */
  priority?: boolean;
  loading?: ImageProps["loading"];
  fetchPriority?: ImageProps["fetchPriority"];
  imgClassName?: string;
  /** Rendered above the photo inside the arch (gradients, captions); does not move with the photo. */
  children?: ReactNode;
};

/**
 * next/image photograph inside an ArchFrame. The reveal waits for the photo to load (1.2s at most once
 * it may open); `ready={false}` holds it closed (e.g. until the intro loader lifts).
 */
export function ArchImage({
  src,
  alt,
  sizes,
  quality = 80,
  preload,
  priority,
  loading,
  fetchPriority,
  imgClassName,
  children,
  ...frame
}: ArchImageProps) {
  const [loaded, setLoaded] = useState(false);
  return (
    <ArchFrame {...frame} overlay={children} loaded={loaded}>
      <Image
        src={src}
        alt={alt}
        fill
        sizes={sizes}
        quality={quality}
        preload={preload || priority || undefined}
        loading={loading}
        fetchPriority={fetchPriority}
        className={cn("object-cover", imgClassName)}
        onLoad={() => setLoaded(true)}
        onError={() => setLoaded(true)}
      />
    </ArchFrame>
  );
}
