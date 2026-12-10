"use client";

import { ReactLenis } from "lenis/react";
import type { ReactNode } from "react";

/** Lenis wheel smoothing for desktop. Touch stays native; reduced-motion is honoured by Lenis. */
export function SmoothScroll({ children }: { children: ReactNode }) {
  return (
    <ReactLenis
      root
      options={{
        lerp: 0.09,
        smoothWheel: true,
        syncTouch: false,
        autoRaf: true,
      }}
    >
      {children}
    </ReactLenis>
  );
}
