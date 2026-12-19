"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { useFinePointer } from "@/components/motion/gold-cursor";
import { cn } from "@/lib/utils";

export type SheenProps = {
  children: ReactNode;
  className?: string;
  as?: "div" | "span";
  /** 0–1: brightness of the light. Default 0.7. */
  intensity?: number;
  /**
   * Also let one band of light travel across the surface the first time it scrolls into view
   * (the "gild" verb). Plays on touch screens too; never with reduced motion. Default false.
   */
  sweep?: boolean;
  /** Turn the pointer light off. */
  disabled?: boolean;
};

/** Each frame the light covers this share of the remaining distance: a soft, liquid follow. */
const FOLLOW = 0.2;
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

/**
 * A surface where a soft spot and a slanted band of light follow the pointer, like light catching
 * polished gold. The light is a clipped overlay (it never changes the wrapper's overflow) moved with
 * transforms through --sheen-x / --sheen-y, updated in requestAnimationFrame; no React state per move.
 * It blends (screen) with whatever is behind the wrapper, so it works both wrapped around a surface and
 * as an overlay above a photograph (`className="absolute inset-0"`, how the site uses it).
 * Nothing happens on touch / coarse pointers or with reduced motion (except the optional one-off sweep
 * on arrival, which also skips reduced motion).
 */
export function Sheen({ children, className, as: Tag = "div", intensity = 0.7, sweep = false, disabled = false }: SheenProps) {
  const fine = useFinePointer();
  const active = fine && !disabled;
  const rootRef = useRef<HTMLElement | null>(null);
  const lightRef = useRef<HTMLSpanElement>(null);
  const dimRef = useRef<HTMLSpanElement>(null);

  // Pointer light.
  useEffect(() => {
    const root = rootRef.current;
    const light = lightRef.current;
    const dim = dimRef.current;
    if (!active || !root || !light || !dim) return;
    /** The two layers that follow the pointer (the light, and the shade around it). */
    const set = (name: string, value: string) => {
      light.style.setProperty(name, value);
      dim.style.setProperty(name, value);
    };

    let targetX = 0;
    let targetY = 0;
    let x = 0;
    let y = 0;
    let clientX = 0;
    let clientY = 0;
    let raf = 0;

    /** Client → local px of the wrapper (also right when an ancestor scales it). */
    const toLocal = () => {
      const r = root.getBoundingClientRect();
      const kx = root.offsetWidth ? r.width / root.offsetWidth : 1;
      const ky = root.offsetHeight ? r.height / root.offsetHeight : 1;
      targetX = (clientX - r.left) / kx;
      targetY = (clientY - r.top) / ky;
    };
    const write = () => {
      set("--sheen-x", `${x.toFixed(1)}px`);
      set("--sheen-y", `${y.toFixed(1)}px`);
    };
    const tick = () => {
      toLocal();
      x += (targetX - x) * FOLLOW;
      y += (targetY - y) * FOLLOW;
      write();
      raf = Math.abs(targetX - x) + Math.abs(targetY - y) > 0.4 ? requestAnimationFrame(tick) : 0;
    };
    const start = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };

    const onEnter = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      clientX = e.clientX;
      clientY = e.clientY;
      // Size the light to the surface and slant the band with the reading direction.
      const w = root.offsetWidth;
      const h = root.offsetHeight;
      const diagonal = Math.hypot(w, h);
      const spot = Math.min(Math.max(diagonal * 0.5, 160), 760);
      set("--sheen-size", `${Math.round(spot)}px`);
      // The shade is centred on the pointer and large enough that its edge never shows.
      set("--sheen-dim-size", `${Math.round(diagonal * 2.4 + spot)}px`);
      set("--sheen-band-w", `${Math.round(diagonal * 2.2)}px`);
      set("--sheen-band-h", `${Math.round(Math.min(Math.max(Math.min(w, h) * 0.32, 56), 200))}px`);
      set("--sheen-angle", getComputedStyle(root).direction === "rtl" ? "22deg" : "-22deg");
      toLocal();
      x = targetX;
      y = targetY;
      write();
      root.setAttribute("data-sheen", "on");
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      clientX = e.clientX;
      clientY = e.clientY;
      if (!root.hasAttribute("data-sheen")) onEnter(e);
      start();
    };
    const onLeave = () => root.removeAttribute("data-sheen");

    root.addEventListener("pointerenter", onEnter);
    root.addEventListener("pointermove", onMove, { passive: true });
    root.addEventListener("pointerleave", onLeave);
    return () => {
      root.removeEventListener("pointerenter", onEnter);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
      cancelAnimationFrame(raf);
      onLeave();
    };
  }, [active]);

  // One sweep of light on arrival.
  useEffect(() => {
    const root = rootRef.current;
    if (!sweep || !root || window.matchMedia(REDUCED_MOTION_QUERY).matches) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        root.setAttribute("data-sheen-sweep", "");
        io.disconnect();
      },
      { threshold: 0.35 },
    );
    io.observe(root);
    return () => io.disconnect();
  }, [sweep]);

  return (
    <Tag
      ref={(node: HTMLElement | null) => {
        rootRef.current = node;
      }}
      className={cn("sheen", className)}
      style={{ "--sheen-strength": Math.min(Math.max(intensity, 0), 1) } as CSSProperties}
    >
      {children}
      {/* A faint warm shade around the lamp (multiplied): on a bright, nearly white photograph screened
          light has no headroom left, and the lit spot reads by contrast instead. Invisible on dark metal. */}
      <span ref={dimRef} className="sheen-dim" aria-hidden="true" />
      <span ref={lightRef} className="sheen-light" aria-hidden="true">
        <span className="sheen-spot" />
        <span className="sheen-band" />
      </span>
      {sweep && <span className="sheen-sweep" aria-hidden="true" />}
    </Tag>
  );
}
