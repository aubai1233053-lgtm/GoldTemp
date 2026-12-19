"use client";

import { animate, frame, cancelFrame, useMotionValue, type AnimationPlaybackControls, type MotionValue } from "motion/react";
import Image from "next/image";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { archMaskPath, archPath, archSpring } from "@/components/motion/arch";
import { MoltenGold } from "@/components/motion/molten-gold";
import type { StoredImage } from "@/lib/types";

/* ==========================================================================
   The hero's arch window.

   Two modes, identical on screen at rest:
   - "css" (server HTML, no JavaScript, reduced motion): the window is the grid cell itself with the
     shared .arch-mask; the photo is placed with container-query units (hero.css).
   - "js" (motion allowed): the window covers the whole stage and is cut by a clip-path whose arch is
     recomputed every frame from the scroll progress. As the visitor scrolls through the pinned hero
     the arch widens, its crown flattens into a rectangle and the photo travels from its crop inside
     the arch to the full-bleed crop — the same cover maths, interpolated, so it never shows an edge.
   ========================================================================== */

type Rect = { x: number; y: number; w: number; h: number };

/**
 * Where the subject sits in the hero photograph (fractions of its width and height). The arch centres
 * on it and the full-bleed crop keeps it as central as the frame allows. The house's hero photographs
 * (and the original layout, which cropped them at 70–72%) place the piece in the right third.
 */
export const FOCAL = { x: 0.77, y: 0.52 } as const;

const EASE_LUXE = [0.22, 1, 0.36, 1] as const;
const DRAW_DURATION = 1.5;
const UNVEIL_DURATION = 1.2;
const ZOOM_DURATION = 1.9;
const ZOOM_FROM = 1.14;
/** Seconds after the entrance starts: the line leads, the photo follows. */
const DRAW_AT = 0.12;
const UNVEIL_AT = 0.36;
/** If the photo has not loaded by the time it should unveil, wait at most this long. */
const READY_TIMEOUT = 1200;
/** Full-bleed, the camera has moved in on the piece: the photo ends this much larger than "cover". */
const END_ZOOM = 1.05;
/** Then, while the last of the pin scrolls by, it keeps settling closer. */
const SETTLE_ZOOM = 0.035;

/** Server-rendered outline for the css mode (viewBox 0 0 100 1000, sliced to the cell's width). */
const STATIC_OUTLINE = archMaskPath("pointed");

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const clamp01 = (v: number) => clamp(v, 0, 1);
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
};
const lerpRect = (a: Rect, b: Rect, t: number): Rect => ({
  x: lerp(a.x, b.x, t),
  y: lerp(a.y, b.y, t),
  w: lerp(a.w, b.w, t),
  h: lerp(a.h, b.h, t),
});
const px = (v: number) => (Math.round(v * 100) / 100).toString();

/** Scroll progress through the pin → how far the arch has opened (a soft start, a settled finish). */
function expansion(p: number) {
  const t = clamp01((p - 0.02) / 0.84);
  return 0.45 * t + 0.55 * smooth(t);
}

/** How far the crown has flattened for a given opening: it keeps its point for a while, then gives way. */
function flatten(e: number) {
  return smooth((e - 0.1) / 0.9);
}

/**
 * The photo's box when it covers `box` (`zoom` times larger), centred on the focal point as far as the
 * edges allow (the same rule as the container-query placement in hero.css). Linear in `box`, so
 * interpolating two of these always covers the interpolated box.
 */
function coverRect(box: Rect, ratio: number, zoom = 1): Rect {
  const w = Math.max(box.w, box.h * ratio) * zoom;
  const h = w / ratio;
  return {
    x: clamp(box.x + box.w / 2 - FOCAL.x * w, box.x + box.w - w, box.x),
    y: clamp(box.y + box.h / 2 - FOCAL.y * h, box.y + box.h - h, box.y),
    w,
    h,
  };
}

/** archPath() (objectBoundingBox units) mapped onto a pixel rect; `close: false` leaves the base open. */
function archInRect(r: Rect, flat: number, close: boolean): string {
  // The natural crown rises 0.56 × width; on a short, wide box keep it inside the box.
  const spring = Math.min(archSpring(r.w, r.h), 0.92);
  const d = archPath(flat, spring);
  return (close ? d : d.replace(/\s*Z\s*$/, "")).replace(
    /(-?\d*\.?\d+),(-?\d*\.?\d+)/g,
    (_, x: string, y: string) => `${px(r.x + Number(x) * r.w)},${px(r.y + Number(y) * r.h)}`,
  );
}

type Geometry = {
  stage: Rect;
  slot: Rect;
  /** Photo box at rest (covering the arch), its layout box (covering the stage) and full-bleed end box. */
  rest: Rect;
  full: Rect;
  end: Rect;
  /** Outline distance from the photo, px. */
  gap: number;
  /** Height of the soft fade at the foot of a floating arch (phones), px. 0 on the floor-standing arch. */
  fadeH: number;
};

export type HeroArchProps = {
  image: StoredImage | null;
  alt: string;
  /** The sticky stage: the coordinate space and the full-bleed rectangle. */
  stageRef: RefObject<HTMLDivElement | null>;
  /** Progress through the pinned scroll, 0–1. */
  progress: MotionValue<number>;
  /** Motion allowed and hydrated: run the scroll-driven window. */
  live: boolean;
  /** "in" starts the entrance (line draws, photo unveils); anything else holds it. */
  entrance: "ssr" | "wait" | "in";
  /** Seconds to wait before the entrance (lets the intro loader open first). */
  delay: number;
  /** The server HTML's failsafe already showed the arch (slow hydration): stay drawn, no replay. */
  instant?: boolean;
};

export function HeroArch({ image, alt, stageRef, progress, live, entrance, delay, instant = false }: HeroArchProps) {
  const cellRef = useRef<HTMLDivElement>(null);
  const windowRef = useRef<HTMLDivElement>(null);
  const curtainRef = useRef<HTMLDivElement>(null);
  const photoRef = useRef<HTMLDivElement>(null);
  const gleamRef = useRef<HTMLDivElement>(null);
  const seamRef = useRef<HTMLDivElement>(null);
  const outlineRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const tipSvgRef = useRef<SVGSVGElement>(null);
  const lineRef = useRef<SVGPathElement>(null);
  const tipRef = useRef<SVGPathElement>(null);
  const glintRef = useRef<HTMLSpanElement>(null);
  const geo = useRef<Geometry | null>(null);
  const loadedRef = useRef(false);
  const [lit, setLit] = useState(false);

  const ratio = image && image.width > 0 && image.height > 0 ? image.width / image.height : 16 / 9;
  // The photo ends full-bleed (a little over "cover"): on screens taller than the photo, that is wider
  // than the viewport (a 16:9 photo on a portrait phone is ~1.8 × its height wide).
  const sizes =
    image && image.width > 0 && image.height > 0
      ? `(max-aspect-ratio: ${Math.round(image.width)}/${Math.round(image.height)}) ${Math.ceil(ratio * END_ZOOM * 100)}vh, ${Math.ceil(END_ZOOM * 100)}vw`
      : "100vw";

  // Entrance progress. Hidden on the server and the first render (CSS hides the same parts until
  // hydration, and shows them without JavaScript).
  const draw = useMotionValue(instant ? 1 : 0);
  const unveil = useMotionValue(instant ? 1 : 0);
  const zoom = useMotionValue(instant ? 1 : ZOOM_FROM);

  /** Paint one frame of the window from the scroll progress and the entrance values. */
  const render = useCallback(() => {
    const g = geo.current;
    const win = windowRef.current;
    const curtain = curtainRef.current;
    const photo = photoRef.current;
    const outline = outlineRef.current;
    const line = lineRef.current;
    const tip = tipRef.current;
    if (!g || !win || !curtain || !outline || !line) return;

    const p = progress.get();
    const e = expansion(p);
    const flat = flatten(e);
    const r = lerpRect(g.slot, g.stage, e);
    win.style.clipPath = `path("${archInRect(r, flat, true)}")`;

    // Outline: the same arch grown by the gap (a touch more at the apex), base left open.
    const o: Rect = { x: r.x - g.gap, y: r.y - g.gap * 1.1, w: r.w + 2 * g.gap, h: r.h + g.gap * 1.1 };
    const outlineD = archInRect(o, flat, false);
    line.setAttribute("d", outlineD);
    tip?.setAttribute("d", outlineD);

    // Two dashes growing from both feet to the apex (pathLength = 1), a molten tip leading each.
    const t = draw.get();
    if (t >= 1) {
      line.style.strokeDasharray = "none";
      if (tip) tip.style.opacity = "0";
    } else {
      const a = 0.5 * Math.max(0, t);
      line.style.strokeDasharray = `${a} ${1 - 2 * a} ${a}`;
      if (tip) {
        const h = Math.min(a, 0.035);
        tip.style.strokeDasharray = `0 ${a - h} ${h} ${1 - 2 * a} ${h} ${a - h}`;
        tip.style.opacity = String(t < 0.82 ? Math.min(1, t * 12) : Math.max(0, (1 - t) / 0.18));
      }
    }
    outline.style.opacity = String((t > 0 ? 1 : 0) * (1 - smooth((e - 0.42) / 0.5)));
    if (g.fadeH > 0) {
      // A floating arch's foot dissolves into the field — photo and line alike — and follows the foot
      // down as the window opens, firming up into a plain edge on the way.
      const foot = r.y + r.h;
      const solid = smooth(e / 0.4);
      const photoFade = `linear-gradient(to bottom, #000 ${px(foot - g.fadeH)}px, rgb(0 0 0 / ${solid.toFixed(3)}) ${px(foot)}px)`;
      const lineFade = `linear-gradient(to bottom, #000 ${px(foot - g.fadeH * 0.8)}px, transparent ${px(foot)}px)`;
      curtain.style.maskImage = photoFade;
      curtain.style.setProperty("-webkit-mask-image", photoFade);
      outline.style.maskImage = lineFade;
      outline.style.setProperty("-webkit-mask-image", lineFade);
    } else if (curtain.style.maskImage) {
      // Resized from the stacked to the wide layout: the arch stands on the floor, no fade.
      for (const el of [curtain, outline]) {
        el.style.removeProperty("mask-image");
        el.style.removeProperty("-webkit-mask-image");
      }
    }

    const glint = glintRef.current;
    if (glint) glint.style.transform = `translate3d(${px(o.x + o.w / 2)}px, ${px(o.y)}px, 0)`;

    // Photo: interpolate between its two covering boxes, then the entrance zoom around the arch centre
    // and the late settle around the piece itself.
    if (photo && image) {
      const pr = lerpRect(g.rest, g.end, e);
      const z = zoom.get();
      const cx = g.slot.x + g.slot.w / 2;
      const cy = g.slot.y + g.slot.h / 2;
      let x = cx + (pr.x - cx) * z;
      let y = cy + (pr.y - cy) * z;
      let w = pr.w * z;
      const settle = 1 + SETTLE_ZOOM * smooth((p - 0.8) / 0.2);
      if (settle > 1) {
        const fx = x + FOCAL.x * w;
        const fy = y + FOCAL.y * (w / ratio);
        x = fx + (x - fx) * settle;
        y = fy + (y - fy) * settle;
        w *= settle;
      }
      photo.style.transform = `translate3d(${px(x - g.full.x)}px, ${px(y - g.full.y)}px, 0) scale(${(w / g.full.w).toFixed(5)})`;
    }

    // Unveil: a curtain rising from the arch's foot to its apex, light riding its edge.
    const u = unveil.get();
    const top = o.y + (1 - u) * (r.y + r.h - o.y);
    curtain.style.clipPath = u >= 1 ? "none" : `inset(${px(top)}px 0 0 0)`;
    const gleam = gleamRef.current;
    if (gleam) {
      gleam.style.transform = `translate3d(0, ${px(top)}px, 0)`;
      gleam.style.opacity = String(u <= 0 || u >= 1 ? 0 : u < 0.12 ? u / 0.12 : u > 0.7 ? ((1 - u) / 0.3) * 0.85 : 0.85);
    }

    // Full-bleed, the photo's foot sinks into the plum the next section stands on.
    const seam = seamRef.current;
    if (seam) seam.style.opacity = String(smooth((e - 0.55) / 0.45));
  }, [draw, unveil, zoom, progress, image, ratio]);

  /** Measure the stage and the cell; lay the photo out at its full-bleed size. False if not laid out yet. */
  const measure = useCallback(() => {
    const stage = stageRef.current;
    const cell = cellRef.current;
    if (!stage || !cell) return false;
    const W = stage.clientWidth;
    const H = stage.clientHeight;
    const slot: Rect = { x: cell.offsetLeft, y: cell.offsetTop, w: cell.offsetWidth, h: cell.offsetHeight };
    if (W < 2 || H < 2 || slot.w < 2 || slot.h < 2) return false;
    const cs = getComputedStyle(cell);
    const gap = Number.parseFloat(cs.getPropertyValue("--hero-gap")) || 12;
    const floats = slot.y + slot.h < H - 1;
    const fadeH = floats ? (Number.parseFloat(cs.getPropertyValue("--hero-fade")) || 0) * slot.h : 0;
    const stageRect: Rect = { x: 0, y: 0, w: W, h: H };
    const full = coverRect(stageRect, ratio);
    geo.current = { stage: stageRect, slot, rest: coverRect(slot, ratio), full, end: coverRect(stageRect, ratio, END_ZOOM), gap, fadeH };

    const photo = photoRef.current;
    if (photo && image) {
      Object.assign(photo.style, { left: `${px(full.x)}px`, top: `${px(full.y)}px`, width: `${px(full.w)}px`, height: `${px(full.h)}px` });
    }
    for (const svg of [svgRef.current, tipSvgRef.current]) {
      svg?.setAttribute("viewBox", `0 0 ${px(W)} ${px(H)}`);
      svg?.setAttribute("preserveAspectRatio", "none");
    }
    return true;
  }, [stageRef, ratio, image]);

  // Live mode: measure, follow resizes, repaint whenever scroll or entrance values change.
  useLayoutEffect(() => {
    if (!live) return;
    const stage = stageRef.current;
    const cell = cellRef.current;
    if (!stage || !cell) return;
    measure();
    render();
    const schedule = () => frame.render(render);
    const ro = new ResizeObserver(() => {
      if (measure()) render();
    });
    ro.observe(stage);
    ro.observe(cell);
    const unsubscribe = [progress, draw, unveil, zoom].map((v) => v.on("change", schedule));

    const win = windowRef.current;
    const curtain = curtainRef.current;
    const photo = photoRef.current;
    const outline = outlineRef.current;
    const line = lineRef.current;
    const tip = tipRef.current;
    const glint = glintRef.current;
    const gleam = gleamRef.current;
    const seam = seamRef.current;
    const svgs = [svgRef.current, tipSvgRef.current];
    return () => {
      ro.disconnect();
      unsubscribe.forEach((off) => off());
      cancelFrame(render);
      geo.current = null;
      // Back to the css mode (reduced motion switched on): drop everything written by hand.
      const reset = (el: HTMLElement | SVGElement | null | undefined, props: string[]) =>
        props.forEach((prop) => el?.style.removeProperty(prop));
      reset(win, ["clip-path"]);
      reset(curtain, ["clip-path", "mask-image", "-webkit-mask-image"]);
      reset(photo, ["left", "top", "width", "height", "transform"]);
      reset(outline, ["opacity", "mask-image", "-webkit-mask-image"]);
      reset(glint, ["transform"]);
      reset(gleam, ["transform", "opacity"]);
      reset(seam, ["opacity"]);
      reset(line, ["stroke-dasharray"]);
      reset(tip, ["stroke-dasharray"]);
      if (tip) tip.style.opacity = "0";
      line?.setAttribute("d", STATIC_OUTLINE);
      tip?.setAttribute("d", STATIC_OUTLINE);
      for (const svg of svgs) {
        svg?.setAttribute("viewBox", "0 0 100 1000");
        svg?.setAttribute("preserveAspectRatio", "xMidYMin slice");
      }
    };
  }, [live, measure, render, stageRef, progress, draw, unveil, zoom]);

  // Entrance: line first, then the photo rises out of the dark and settles from a slight zoom.
  useEffect(() => {
    if (entrance !== "in") return;
    if (!live || instant) {
      draw.set(1);
      unveil.set(1);
      zoom.set(1);
      return;
    }
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const controls: AnimationPlaybackControls[] = [];
    const drawAnim = animate(draw, 1, { duration: DRAW_DURATION, ease: EASE_LUXE, delay: delay + DRAW_AT });
    controls.push(drawAnim);
    void drawAnim.then(() => {
      if (!cancelled) setLit(true);
    });

    const started = performance.now();
    const unveilPhoto = () => {
      if (cancelled || controls.length > 1) return;
      const waited = (performance.now() - started) / 1000;
      const at = Math.max(0, delay + UNVEIL_AT - waited);
      controls.push(
        animate(unveil, 1, { duration: UNVEIL_DURATION, ease: EASE_LUXE, delay: at }),
        animate(zoom, 1, { duration: ZOOM_DURATION, ease: EASE_LUXE, delay: at }),
      );
    };
    const img = photoRef.current?.querySelector("img");
    if (!image || loadedRef.current || img?.complete) unveilPhoto();
    else {
      const onLoad = () => unveilPhoto();
      img?.addEventListener("load", onLoad, { once: true });
      img?.addEventListener("error", onLoad, { once: true });
      timer = setTimeout(unveilPhoto, READY_TIMEOUT);
    }
    return () => {
      cancelled = true;
      clearTimeout(timer);
      controls.forEach((c) => c.stop());
    };
    // Plays once per mount; a later delay change does not replay it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entrance, live]);

  const mode = live ? "js" : "css";
  const glintLit = lit || (entrance === "in" && (!live || instant));
  const photoVars = { "--hero-ratio": ratio, "--hero-fx": FOCAL.x, "--hero-fy": FOCAL.y } as CSSProperties;

  return (
    <div ref={cellRef} className="hero-cell" data-mode={mode}>
      <div ref={windowRef} className={live ? "hero-window" : "hero-window arch-mask"} data-mode={mode}>
        <div ref={curtainRef} className="hero-curtain" data-reveal="">
          <div ref={photoRef} className={image ? "hero-photo" : "hero-photo hero-photo--molten"} style={photoVars}>
            {image ? (
              <Image
                src={image.url}
                alt={alt}
                fill
                preload
                sizes={sizes}
                quality={80}
                className="object-cover"
                onLoad={() => {
                  loadedRef.current = true;
                }}
              />
            ) : (
              <MoltenGold tone="dark" intensity={0.95} scale={1.35} />
            )}
          </div>
        </div>
        <div ref={seamRef} aria-hidden="true" className="hero-seam" />
        <div ref={gleamRef} aria-hidden="true" className="hero-gleam" />
      </div>

      <div ref={outlineRef} aria-hidden="true" className="hero-outline" data-mode={mode} data-reveal="">
        <svg ref={svgRef} className="hero-outline-svg" viewBox="0 0 100 1000" preserveAspectRatio="xMidYMin slice" focusable="false">
          <path ref={lineRef} className="hero-outline-line" d={STATIC_OUTLINE} pathLength={1} vectorEffect="non-scaling-stroke" />
        </svg>
        <svg
          ref={tipSvgRef}
          className="hero-outline-svg hero-outline-tip"
          viewBox="0 0 100 1000"
          preserveAspectRatio="xMidYMin slice"
          focusable="false"
        >
          <path ref={tipRef} d={STATIC_OUTLINE} pathLength={1} vectorEffect="non-scaling-stroke" style={{ opacity: 0 }} />
        </svg>
        {/* A small rhombus where the two lines meet: lit once the arch is drawn. */}
        <span ref={glintRef} className="hero-glint" data-lit={glintLit || undefined}>
          <span className="hero-glint-gem" />
        </span>
      </div>
    </div>
  );
}
