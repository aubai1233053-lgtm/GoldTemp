"use client";

import { cancelFrame, frame, motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { useEffect, useRef, type ReactNode } from "react";
import { useFinePointer } from "@/components/motion/gold-cursor";
import { cn } from "@/lib/utils";

export type MagneticProps = {
  children: ReactNode;
  /** 0–1: how far the element follows the pointer. Default 0.3. */
  strength?: number;
  /** Classes for the wrapper (an inline-flex span by default). Visual styles here form the "body" that leans less. */
  className?: string;
  /** How far outside the element, in px, the pull begins; it fades in toward the edge. Default 56. */
  radius?: number;
  /** Turn the lean off (same markup, no motion). */
  disabled?: boolean;
};

/** Slightly under-damped: follows softly and springs back with a small settle. */
const SPRING = { stiffness: 190, damping: 16, mass: 0.6 };
/** The content travels this much further than the wrapper, so the CTA reads as layered. */
const DEPTH = 0.45;
/** Largest lean at strength 1, in px (0.3 → 18px). Keeps wide buttons from sliding away. */
const MAX_SHIFT = 60;

const smoothstep = (t: number) => t * t * (3 - 2 * t);
const clampAbs = (v: number, max: number) => Math.max(-max, Math.min(max, v));

/**
 * Wraps a call to action so it leans toward a nearby pointer and springs back when it leaves; the
 * content leans a little further than the wrapper for depth. Works around <Link>, <a> and <button>:
 * only transforms move, so clicks, focus and the focus ring behave as usual. Off on touch / coarse
 * pointers and with reduced motion.
 */
export function Magnetic({ children, strength = 0.16, className, radius = 56, disabled = false }: MagneticProps) {
  const fine = useFinePointer();
  const active = fine && !disabled && strength > 0;
  const ref = useRef<HTMLSpanElement>(null);

  const targetX = useMotionValue(0);
  const targetY = useMotionValue(0);
  const x = useSpring(targetX, SPRING);
  const y = useSpring(targetY, SPRING);
  const innerX = useTransform(x, (v) => v * DEPTH);
  const innerY = useTransform(y, (v) => v * DEPTH);

  useEffect(() => {
    const el = ref.current;
    if (!active || !el) return;
    const k = Math.min(Math.max(strength, 0), 1);
    const reach = Math.max(radius, 0);
    let pointerX = 0;
    let pointerY = 0;
    let hasPointer = false;
    let claimedByOther = false;
    let listening = false;

    const settle = () => {
      targetX.set(0);
      targetY.set(0);
    };

    // Runs in Motion's read phase, once per frame at most.
    const measure = () => {
      if (!hasPointer) return;
      if (claimedByOther) return settle();
      const r = el.getBoundingClientRect();
      // The rect includes the current lean; remove it to get the resting box.
      const cx = r.left - x.get() + r.width / 2;
      const cy = r.top - y.get() + r.height / 2;
      const dx = pointerX - cx;
      const dy = pointerY - cy;
      const outside = Math.hypot(Math.max(Math.abs(dx) - r.width / 2, 0), Math.max(Math.abs(dy) - r.height / 2, 0));
      if (reach > 0 ? outside >= reach : outside > 0) return settle();
      const pull = reach > 0 ? smoothstep(1 - outside / reach) : 1;
      const max = MAX_SHIFT * k;
      targetX.set(clampAbs(dx * k * pull, max));
      targetY.set(clampAbs(dy * k * pull, max));
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      pointerX = e.clientX;
      pointerY = e.clientY;
      hasPointer = true;
      // Neighbouring CTAs: the one under the pointer leans, the others stay put instead of colliding.
      const over = e.target instanceof Element ? e.target.closest(".magnetic") : null;
      claimedByOther = over !== null && over !== el;
      frame.read(measure);
    };
    const onScroll = () => frame.read(measure);
    const onOut = (e: PointerEvent) => {
      if (e.relatedTarget) return;
      hasPointer = false; // left the window
      settle();
    };
    const onBlur = () => {
      hasPointer = false;
      settle();
    };

    const listen = (on: boolean) => {
      if (on === listening) return;
      listening = on;
      if (on) {
        window.addEventListener("pointermove", onMove, { passive: true });
        window.addEventListener("scroll", onScroll, { passive: true });
        document.addEventListener("pointerout", onOut);
        window.addEventListener("blur", onBlur);
        return;
      }
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("pointerout", onOut);
      window.removeEventListener("blur", onBlur);
      cancelFrame(measure);
      hasPointer = false;
      settle();
    };

    // Only listen while the element is on (or near) the screen.
    const io = new IntersectionObserver(([entry]) => listen(Boolean(entry?.isIntersecting)), {
      rootMargin: `${reach}px`,
    });
    io.observe(el);

    return () => {
      io.disconnect();
      listen(false);
    };
  }, [active, strength, radius, targetX, targetY, x, y]);

  return (
    <motion.span ref={ref} className={cn("magnetic", className ?? "inline-flex")} style={{ x, y }}>
      <motion.span className="magnetic-content" style={{ x: innerX, y: innerY }}>
        {children}
      </motion.span>
    </motion.span>
  );
}
