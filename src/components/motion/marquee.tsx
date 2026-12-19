"use client";

import {
  animate,
  clamp,
  inView,
  motion,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
  wrap,
  type AnimationPlaybackControls,
} from "motion/react";
import { useEffect, useRef, useState, type CSSProperties, type FocusEvent, type PointerEvent, type ReactNode } from "react";
import { cn } from "@/lib/utils";

export type MarqueeProps = {
  children: ReactNode;
  /** Seconds for one loop. Default 40. */
  duration?: number;
  /** Run against the reading direction. */
  reverse?: boolean;
  /** Scroll speed nudges the marquee (and flips it when scrolling up). Default true. */
  scrollVelocity?: boolean;
  className?: string;
  /** Accessible name for the region. */
  label?: string;
  /** Space between items and between copies (any CSS length). Default 3rem (`--mq-gap`). */
  gap?: string;
  /** Soft fade at both edges. Default true. */
  fade?: boolean;
};

const LUXE = [0.22, 1, 0.36, 1] as const;

/**
 * Endless horizontal band. The children are rendered once for real and repeated in aria-hidden,
 * inert copies; the track moves one copy-width per `duration` and wraps, so the loop is seamless.
 * It travels with the reading direction (mirrored in Arabic), is pushed by page scroll speed
 * (scrolling up runs it backwards, then it eases back), slows to a stop on hover and while it holds
 * keyboard focus (the focused link is brought into view), and sleeps offscreen. Reduced motion: a
 * single, centred, wrapping row (CSS in motion-type.css).
 */
export function Marquee({
  children,
  duration = 40,
  reverse = false,
  scrollVelocity = true,
  className,
  label,
  gap,
  fade = true,
}: MarqueeProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const groupRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const [copies, setCopies] = useState(2);
  const x = useMotionValue(0);
  // Per-frame state lives in a ref: nothing here re-renders while the band runs.
  const state = useRef({ pos: 0, width: 0, rtl: false, visible: false, hover: false, focus: false, speed: 1 });
  const focusAnim = useRef<AnimationPlaybackControls | null>(null);

  // Page scroll speed (px/s) → a smoothed, signed push: +1000 px/s ≈ 3× faster, scrolling up reverses.
  const { scrollY } = useScroll();
  const smoothVelocity = useSpring(useVelocity(scrollY), { damping: 50, stiffness: 400 });
  const push = useTransform(smoothVelocity, [0, 1000], [0, 3], { clamp: false });

  useEffect(() => {
    const root = rootRef.current;
    const group = groupRef.current;
    if (!root || !group) return;
    const s = state.current;
    s.rtl = getComputedStyle(root).direction === "rtl";

    // Layout widths (not transformed boxes): one group = one period of the loop.
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        // borderBoxSize keeps sub-pixel precision, so the wrap point never jumps by a rounding error.
        if (entry.target === group) s.width = entry.borderBoxSize?.[0]?.inlineSize ?? group.offsetWidth;
      }
      if (s.width > 0) setCopies(Math.max(2, Math.ceil(root.clientWidth / s.width) + 1));
    });
    observer.observe(root);
    observer.observe(group);

    const stopInView = inView(
      root,
      () => {
        s.visible = true;
        return () => {
          s.visible = false;
        };
      },
      { margin: "160px 0px" },
    );

    return () => {
      observer.disconnect();
      stopInView();
      focusAnim.current?.stop();
    };
  }, []);

  useAnimationFrame((_, delta) => {
    const s = state.current;
    if (reduce || !s.visible || s.focus || s.width <= 0) return;
    const dt = Math.min(delta, 64) / 1000;
    // Ease towards a stop on hover and back again (time constant ≈ 0.2s).
    s.speed += ((s.hover ? 0 : 1) - s.speed) * (1 - Math.exp(-dt / 0.2));
    const boost = scrollVelocity ? clamp(-6, 6, push.get()) : 0;
    // LTR travels left (towards the start), RTL travels right; `reverse` flips either.
    const sign = (s.rtl ? 1 : -1) * (reverse ? -1 : 1);
    const next = s.pos + sign * (s.width / duration) * (1 + boost) * s.speed * dt;
    // The first copy starts at the inline start: x ∈ [-width, 0] in LTR and [0, width] in RTL.
    s.pos = s.rtl ? wrap(0, s.width, next) : wrap(-s.width, 0, next);
    x.set(s.pos);
  });

  const onPointerEnter = (e: PointerEvent) => {
    if (e.pointerType !== "touch") state.current.hover = true;
  };
  const onPointerLeave = () => {
    state.current.hover = false;
  };

  // Keyboard focus stops the band and slides the focused link fully into view.
  const onFocus = (e: FocusEvent<HTMLDivElement>) => {
    const s = state.current;
    const root = rootRef.current;
    s.focus = true;
    s.speed = 0;
    if (!root || reduce || s.width <= 0 || !(e.target instanceof HTMLElement)) return;
    const box = root.getBoundingClientRect();
    const item = e.target.getBoundingClientRect();
    const margin = Math.min(box.width * 0.12, 120);
    let shift = 0;
    if (item.left < box.left + margin) shift = box.left + margin - item.left;
    else if (item.right > box.right - margin) shift = box.right - margin - item.right;
    if (!shift) return;
    // The first copy may move up to `margin` past its resting edge (a brief gap while focused); the
    // loop's wrap absorbs the overshoot seamlessly when it resumes.
    const target = s.rtl ? clamp(-margin, s.width, x.get() + shift) : clamp(-s.width, margin, x.get() + shift);
    focusAnim.current?.stop();
    focusAnim.current = animate(x, target, { duration: 0.6, ease: LUXE });
  };
  const onBlur = (e: FocusEvent<HTMLDivElement>) => {
    if (rootRef.current?.contains(e.relatedTarget as Node | null)) return;
    focusAnim.current?.stop();
    state.current.focus = false;
    state.current.pos = x.get();
  };

  const vars = gap ? ({ "--mq-gap": gap } as CSSProperties) : undefined;

  return (
    <div
      ref={rootRef}
      role={label ? "region" : undefined}
      aria-label={label}
      className={cn("marquee", className)}
      data-fade={fade ? "" : undefined}
      style={vars}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
      onFocus={onFocus}
      onBlur={onBlur}
    >
      <motion.div className="mq-track" style={{ x }}>
        <div ref={groupRef} className="mq-group">
          {children}
        </div>
        {Array.from({ length: copies - 1 }, (_, i) => (
          <div key={i} className="mq-group mq-copy" aria-hidden="true" inert>
            {children}
          </div>
        ))}
      </motion.div>
    </div>
  );
}
