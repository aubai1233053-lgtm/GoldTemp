"use client";

import { cancelFrame, frame, type MotionValue } from "motion/react";
import Image from "next/image";
import { useCallback, useLayoutEffect, useRef, type CSSProperties } from "react";
import { archMaskPath, archPath, archSpring } from "@/components/motion/arch";
import { MoltenGold } from "@/components/motion/molten-gold";
import type { StoredImage } from "@/lib/types";

/* ==========================================================================
   The hero's arch window.

   Every box here is laid out by CSS (hero.css) from the server HTML on, and hydration never changes
   one: the cell is the grid item; the window is the cell; the curtain and the outline are large boxes
   reaching past the stage around the cell; the photo is laid out at --hero-k times its resting size
   and scaled down to rest by a transform. So the first paint is final (no layout shift at hydration)
   and the entrance (outline draw, unveil, settle) is pure CSS that starts on the first paint.

   Two modes, identical on screen at rest:
   - "css" (server HTML, no JavaScript, reduced motion): the window carries the shared .arch-mask.
   - "js" (motion allowed): the window is cut by a clip-path whose arch is recomputed from the scroll
     progress through the pinned hero. The arch opens into a monumental niche — wider, its crown under
     the header, standing on the floor — while the photograph moves in on the piece (transforms only).
     The resting gold line steps aside and the niche's own line draws itself from its feet to its apex,
     arriving with the window; both lines are static paths, so scrolling repaints nothing. The molten
     field stays around it: the gold never leaves the screen.
   ========================================================================== */

type Rect = { x: number; y: number; w: number; h: number };

/**
 * Where the subject sits in the hero photograph (fractions of its width and height). The arch centres
 * on it at rest and as it opens. The house's hero photographs place the piece in the right third.
 */
export const FOCAL = { x: 0.77, y: 0.52 } as const;

/** Opened, the photo has grown with the arch (a little less, so the piece keeps some air)… */
const FOLLOW = 0.9;
/** …and covers the opened arch at least this much over "cover". */
const END_ZOOM = 1.04;
/** Then, while the last of the pin scrolls by, it keeps settling closer. */
const SETTLE_ZOOM = 0.03;

/** Server-rendered outline for the css mode (viewBox 0 0 100 1000, sliced to the frame's width). */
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
export function expansion(p: number) {
  const t = clamp01((p - 0.02) / 0.84);
  return 0.45 * t + 0.55 * smooth(t);
}

/**
 * The photo's box when it covers `box` (`zoom` times larger, at least `minW` wide), centred on the focal
 * point as far as the edges allow (the same rule as the container-query placement in hero.css); `at`
 * is where the focal point sits down the box.
 */
function coverRect(box: Rect, ratio: number, zoom = 1, minW = 0, at = 0.5): Rect {
  const w = Math.max(box.w, box.h * ratio, minW) * zoom;
  const h = w / ratio;
  return {
    x: clamp(box.x + box.w / 2 - FOCAL.x * w, box.x + box.w - w, box.x),
    y: clamp(box.y + box.h * at - FOCAL.y * h, box.y + box.h - h, box.y),
    w,
    h,
  };
}

/** archPath() (objectBoundingBox units) mapped onto a pixel rect; `close: false` leaves the base open. */
function archInRect(r: Rect, close: boolean, dx = 0, dy = 0): string {
  // The crown rises 0.56 × width, exactly like the .arch-mask of the css mode.
  const d = archPath(0, Math.min(archSpring(r.w, r.h), 0.92));
  return (close ? d : d.replace(/\s*Z\s*$/, "")).replace(
    /(-?\d*\.?\d+),(-?\d*\.?\d+)/g,
    (_, x: string, y: string) => `${px(r.x - dx + Number(x) * r.w)},${px(r.y - dy + Number(y) * r.h)}`,
  );
}

/** Everything in the cell's own coordinates (origin: its top-left corner), px. */
type Geometry = {
  slot: Rect;
  /** The opened arch. */
  end: Rect;
  /** Photo: its layout box (before transforms), at rest (covering the arch) and opened. */
  layout: Rect;
  rest: Rect;
  open: Rect;
  /** The opened niche's line, in its frame's coordinates: from above its apex (glint included) to its feet. */
  lineTop: number;
  lineFoot: number;
  /** Height of the soft fade at the foot of a floating arch (stacked layout), px. 0 when it stands on the floor. */
  fadeH: number;
};

export type HeroArchProps = {
  image: StoredImage | null;
  alt: string;
  /** Progress through the pinned scroll, 0–1. */
  progress: MotionValue<number>;
  /** Motion allowed and hydrated: run the scroll-driven window. */
  live: boolean;
  /** The page is covered (mobile menu open): stop the molten stand-in if there is no photo. */
  paused?: boolean;
};

export function HeroArch({ image, alt, progress, live, paused = false }: HeroArchProps) {
  const cellRef = useRef<HTMLDivElement>(null);
  const windowRef = useRef<HTMLDivElement>(null);
  const curtainRef = useRef<HTMLDivElement>(null);
  const photoRef = useRef<HTMLDivElement>(null);
  const seamRef = useRef<HTMLDivElement>(null);
  const restLineRef = useRef<HTMLDivElement>(null);
  const openRef = useRef<HTMLDivElement>(null);
  const openLineRef = useRef<HTMLDivElement>(null);
  const openSvgRef = useRef<SVGSVGElement>(null);
  const openGlintRef = useRef<HTMLSpanElement>(null);
  const geo = useRef<Geometry | null>(null);
  /** Last painted opening, to skip frames that would write the same values again. */
  const painted = useRef(Number.NaN);

  const ratio = image && image.width > 0 && image.height > 0 ? image.width / image.height : 16 / 9;
  // Laid out at --hero-k × the arch's cover size and shown up to about that size once the arch has
  // opened: roughly 1.3 × the stage height in the side-by-side layout, 0.8 × stacked.
  const sizes = `(min-aspect-ratio: 1/1) ${Math.ceil(ratio * 130)}vh, ${Math.max(100, Math.ceil(ratio * 80))}vh`;

  /**
   * Paint one frame of the window from the scroll progress. Only composited properties change here
   * (one clip-path, transforms, opacities, an inset clip): nothing is laid out or repainted on scroll.
   */
  const render = useCallback(
    (force = false) => {
      const g = geo.current;
      const win = windowRef.current;
      const curtain = curtainRef.current;
      const restLine = restLineRef.current;
      const openLine = openLineRef.current;
      if (!g || !win || !curtain || !restLine || !openLine) return;

      const p = progress.get();
      const e = expansion(p);
      const settle = 1 + SETTLE_ZOOM * smooth((p - 0.8) / 0.2);
      const key = e + settle * 10;
      if (!force && key === painted.current) return;
      painted.current = key;

      const r = lerpRect(g.slot, g.end, e);
      win.style.clipPath = `path("${archInRect(r, true)}")`;

      // The resting line gives way as soon as the window starts to open, and the opened niche's line
      // (a static path) draws itself from its feet up to its apex, arriving with the window.
      const restO = 1 - smooth(e / 0.16);
      restLine.style.opacity = restO >= 1 ? "" : px(restO);
      const k = smooth((e - 0.06) / 0.9);
      openLine.style.clipPath = `inset(${px(lerp(g.lineFoot + 2, g.lineTop, k))}px -4000px -4000px -4000px)`;
      const glint = openGlintRef.current;
      if (glint) glint.style.opacity = px(smooth((k - 0.9) / 0.1));

      // A floating arch's foot dissolves into the field (stacked): the curtain carries that fade and
      // follows the foot down as the window opens (the photo inside is moved back by the same amount).
      const dy = g.fadeH > 0 ? r.y + r.h - g.slot.h : 0;
      curtain.style.transform = dy ? `translate3d(0, ${px(dy)}px, 0)` : "";

      // Photo: from its rest box to the opened one (and the late settle around the piece), as a
      // transform of its layout box (transform-origin 0 0).
      const photo = photoRef.current;
      if (photo) {
        const pr = lerpRect(g.rest, g.open, e);
        let { x, y, w } = pr;
        if (settle > 1) {
          const fx = x + FOCAL.x * w;
          const fy = y + FOCAL.y * (w / ratio);
          x = fx + (x - fx) * settle;
          y = fy + (y - fy) * settle;
          w *= settle;
        }
        photo.style.transform = `translate3d(${px(x - g.layout.x)}px, ${px(y - g.layout.y - dy)}px, 0) scale(${(w / g.layout.w).toFixed(5)})`;
      }

      // Standing on the floor, the opened photo's foot sinks into the plum the next section stands on.
      const seam = seamRef.current;
      if (seam && g.fadeH === 0) seam.style.opacity = px(smooth((e - 0.45) / 0.55));
    },
    [progress, ratio],
  );

  /** Measure the stage and the cell, and draw the opened niche's line. False if not laid out yet. */
  const measure = useCallback(() => {
    const cell = cellRef.current;
    const stage = cell?.parentElement;
    const photo = photoRef.current;
    const curtain = curtainRef.current;
    const open = openRef.current;
    const openLine = openLineRef.current;
    const svg = openSvgRef.current;
    if (!cell || !stage || !photo || !curtain || !open || !openLine || !svg) return false;
    const W = stage.clientWidth;
    const H = stage.clientHeight;
    // Exact (fractional) boxes: nothing between the stage and the cell is transformed.
    const stageBox = stage.getBoundingClientRect();
    const cellBox = cell.getBoundingClientRect();
    const cw = cellBox.width;
    const ch = cellBox.height;
    if (W < 2 || H < 2 || cw < 2 || ch < 2) return false;
    // Cell position in the stage (its padding box: the stage has no border).
    const cx = cellBox.left - stageBox.left;
    const cy = cellBox.top - stageBox.top;
    const cs = getComputedStyle(cell);
    const ss = getComputedStyle(stage);
    const gap = Number.parseFloat(cs.getPropertyValue("--hero-gap")) || 12;
    const fade = Number.parseFloat(cs.getPropertyValue("--hero-fade")) || 0;
    const floats = cy + ch < H - 1;
    const rtl = ss.direction === "rtl";
    const padL = Number.parseFloat(ss.paddingLeft) || 0;
    const padR = Number.parseFloat(ss.paddingRight) || 0;
    // Keep clear of a mobile toolbar (the stage is the large viewport).
    const bar = Math.max(0, H - window.innerHeight);

    // The opened arch, in stage coordinates. Its crown stays under the header (the glint rides
    // 15px above the line).
    let end: Rect;
    if (!floats) {
      // Side by side: it grows from its own (end) side towards the copy, standing on the floor, and
      // leaves the start side to the headline's title card.
      const top = Math.max(H * 0.11, 92);
      const w = Math.min(W * 0.5, (H - top) * 0.86, cw * 2.2);
      const edge = rtl ? padL * 0.6 : W - padR * 0.6;
      end = { x: rtl ? edge : edge - w, y: top, w, h: H - top };
    } else {
      // Stacked: the full width between the margins, from under the header down to the title card.
      const top = Math.max(H * 0.095, 76);
      const bottom = H - bar - Math.max(H * 0.16, 120);
      const w = Math.min((W - padL - padR) * 0.88, (bottom - top) * 0.62);
      end = { x: (W - w) / 2, y: top, w, h: Math.max(bottom - top, ch) };
    }
    // To the cell's coordinates.
    end.x -= cx;
    end.y -= cy;
    const slot: Rect = { x: 0, y: 0, w: cw, h: ch };
    const rest = coverRect(slot, ratio);
    // The photo grows with the arch so the piece keeps filling it, a little above the middle: under the
    // tall crown, off the floor.
    const open_ = coverRect(end, ratio, END_ZOOM, rest.w * (end.w / cw) * FOLLOW, floats ? 0.5 : 0.45);

    // Layout boxes, relative to the cell (the curtain is a big box around it), from the used values
    // (offsets are rounded; transforms do not change these).
    const used = (el: Element | null | undefined) => {
      const s = el ? getComputedStyle(el) : null;
      return {
        x: Number.parseFloat(s?.left ?? "") || 0,
        y: Number.parseFloat(s?.top ?? "") || 0,
        w: Number.parseFloat(s?.width ?? "") || 0,
        h: Number.parseFloat(s?.height ?? "") || 0,
      };
    };
    const c = used(curtain);
    const z = used(photo.parentElement);
    const ph = used(photo);
    const layout: Rect = { x: c.x + z.x + ph.x, y: c.y + z.y + ph.y, w: ph.w, h: ph.h };
    if (layout.w < 2) return false;

    // The opened niche's line: the opened arch grown by the gap (a touch more at the apex), base left
    // open. Its frame is sized to it (with room for the glint above the apex and the halo at the sides)
    // and the path is drawn once per size, in the frame's pixel space.
    const o: Rect = { x: end.x - gap, y: end.y - gap * 1.1, w: end.w + 2 * gap, h: end.h + gap * 1.1 };
    const box: Rect = { x: o.x - 8, y: o.y - 32, w: o.w + 16, h: o.h + 32 };
    const big = used(open);
    openLine.style.left = `${px(box.x - big.x)}px`;
    openLine.style.top = `${px(box.y - big.y)}px`;
    openLine.style.width = `${px(box.w)}px`;
    openLine.style.height = `${px(box.h)}px`;
    svg.setAttribute("viewBox", `0 0 ${px(box.w)} ${px(box.h)}`);
    const d = archInRect(o, false, box.x, box.y);
    for (const path of svg.querySelectorAll("path")) path.setAttribute("d", d);
    const glint = openGlintRef.current;
    if (glint) glint.style.transform = `translate3d(${px(o.x + o.w / 2 - box.x)}px, ${px(o.y - box.y)}px, 0)`;
    // Its foot dissolves into the field like the photo's (stacked), fixed for this size: a mask on the
    // frame itself, which only its clip changes on scroll.
    const fadeH = floats ? fade * ch : 0;
    if (fadeH > 0) {
      const lineFade = `linear-gradient(to bottom, #000 ${px(box.h - fadeH * 0.8)}px, transparent ${px(box.h)}px)`;
      openLine.style.setProperty("mask-image", lineFade);
      openLine.style.setProperty("-webkit-mask-image", lineFade);
    } else {
      openLine.style.removeProperty("mask-image");
      openLine.style.removeProperty("-webkit-mask-image");
    }
    curtain.style.willChange = fadeH > 0 ? "transform" : "";

    geo.current = {
      slot,
      end,
      layout,
      rest,
      open: open_,
      lineTop: 0,
      lineFoot: box.h,
      fadeH,
    };
    open.dataset.ready = "";
    return true;
  }, [ratio]);

  // Live mode: measure, follow resizes, repaint whenever the scroll progress changes. Everything it
  // needs is inside this component (the stage is the cell's parent), so it also works when the hero
  // mounts on a client-side navigation, where `live` is already true on the first render.
  useLayoutEffect(() => {
    if (!live) return;
    const cell = cellRef.current;
    const stage = cell?.parentElement;
    if (!cell || !stage) return;
    if (measure()) render(true);
    const paint = () => render();
    const schedule = () => frame.render(paint);
    const ro = new ResizeObserver(() => {
      if (measure()) render(true);
    });
    ro.observe(stage);
    ro.observe(cell);
    const unsubscribe = progress.on("change", schedule);

    const win = windowRef.current;
    const curtain = curtainRef.current;
    const photo = photoRef.current;
    const restLine = restLineRef.current;
    const seam = seamRef.current;
    return () => {
      ro.disconnect();
      unsubscribe();
      cancelFrame(paint);
      geo.current = null;
      painted.current = Number.NaN;
      // Back to the css mode (reduced motion switched on): drop everything written by hand.
      const reset = (el: HTMLElement | null | undefined, props: string[]) => props.forEach((prop) => el?.style.removeProperty(prop));
      reset(win, ["clip-path"]);
      reset(curtain, ["transform", "will-change"]);
      reset(photo, ["transform"]);
      reset(restLine, ["opacity"]);
      reset(seam, ["opacity"]);
    };
  }, [live, measure, render, progress]);

  const mode = live ? "js" : "css";
  const photoVars = { "--hero-ratio": ratio, "--hero-fx": FOCAL.x, "--hero-fy": FOCAL.y } as CSSProperties;

  return (
    <div ref={cellRef} className="hero-cell" data-mode={mode}>
      <div ref={windowRef} className={live ? "hero-window" : "hero-window arch-mask"} data-mode={mode}>
        <div ref={curtainRef} className="hero-curtain" data-reveal="">
          <div className="hero-zoom" data-reveal="">
            <div ref={photoRef} className="hero-photo" style={photoVars}>
              {image ? (
                <Image src={image.url} alt={alt} fill preload sizes={sizes} quality={80} className="object-cover" />
              ) : (
                <MoltenGold tone="dark" intensity={0.95} scale={1.35} paused={paused} />
              )}
            </div>
          </div>
        </div>
        <div ref={seamRef} aria-hidden="true" className="hero-seam" />
        <div aria-hidden="true" className="hero-gleam" />
      </div>

      {/* The resting line (server HTML): the cell grown by the gap, drawn by CSS on arrival. */}
      <div aria-hidden="true" className="hero-outline" data-mode={mode} data-reveal="">
        <div ref={restLineRef} className="hero-outline-frame hero-outline-rest">
          <svg className="hero-outline-svg" viewBox="0 0 100 1000" preserveAspectRatio="xMidYMin slice" focusable="false">
            <path className="hero-outline-halo" d={STATIC_OUTLINE} vectorEffect="non-scaling-stroke" />
            <path className="hero-outline-line" d={STATIC_OUTLINE} vectorEffect="non-scaling-stroke" />
          </svg>
          <svg className="hero-outline-svg hero-outline-tip" viewBox="0 0 100 1000" preserveAspectRatio="xMidYMin slice" focusable="false">
            <path d={STATIC_OUTLINE} vectorEffect="non-scaling-stroke" />
          </svg>
          {/* A small rhombus where the two lines meet: lit once the arch is drawn. */}
          <span className="hero-glint">
            <span className="hero-glint-gem" />
          </span>
        </div>
      </div>

      {/* Live mode: the opened niche's line, drawn from its feet up while the window opens into it. */}
      {live && (
        <div ref={openRef} aria-hidden="true" className="hero-outline-open">
          <div ref={openLineRef} className="hero-outline-frame">
            <svg ref={openSvgRef} className="hero-outline-svg" preserveAspectRatio="none" focusable="false">
              <path className="hero-outline-halo" vectorEffect="non-scaling-stroke" />
              <path className="hero-outline-line" vectorEffect="non-scaling-stroke" />
            </svg>
            <span ref={openGlintRef} className="hero-glint hero-glint-open">
              <span className="hero-glint-gem" />
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
