"use client";

import { ReactLenis } from "lenis/react";
import type { ReactNode } from "react";

/**
 * Lenis wheel smoothing for desktop: a slow, weighted glide. Touch stays native, and Lenis turns
 * itself off under prefers-reduced-motion (respectReducedMotion, on by default).
 *
 * - Clicking a link to another page kills any glide still running, so the next page starts at its
 *   own top instead of inheriting the old page's momentum (stopInertiaOnNavigate).
 * - In-page anchors (the #main skip link) stay native jumps; the back-to-top control
 *   (chrome-back-to-top.tsx) asks Lenis for a glide and then moves focus itself.
 * - Scroll containers marked data-lenis-prevent (the mobile menu) scroll natively.
 */
export function SmoothScroll({ children }: { children: ReactNode }) {
  return (
    <ReactLenis
      root
      options={{
        lerp: 0.09,
        smoothWheel: true,
        syncTouch: false,
        autoRaf: true,
        stopInertiaOnNavigate: true,
      }}
    >
      {children}
    </ReactLenis>
  );
}
