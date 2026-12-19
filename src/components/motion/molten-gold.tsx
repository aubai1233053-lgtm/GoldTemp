"use client";

import { cn } from "@/lib/utils";

export type MoltenGoldProps = {
  /** Positioned by the parent; the canvas fills it (absolute inset-0). */
  className?: string;
  /** Overall brightness of the gold, 0–1. Default 0.6. */
  intensity?: number;
  /** Flow speed multiplier. Default 1. */
  speed?: number;
  /** Pointer acts as a lamp moving over the metal. Default true. */
  interactive?: boolean;
  /** "dark": plum ground with gold veins (section backgrounds). "bright": a full gold surface (fills, loader). */
  tone?: "dark" | "bright";
  /** Freeze the animation (keeps the last frame). */
  paused?: boolean;
  /** Called after the first frame is drawn. */
  onReady?: () => void;
};

/** STUB — replaced by the WebGL implementation. Static gradient stand-in with the final API. */
export function MoltenGold({ className, tone = "dark" }: MoltenGoldProps) {
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0", className)}
      style={{
        background:
          tone === "bright"
            ? "radial-gradient(ellipse at 40% 30%, #f2d597, #c5a059 45%, #7a5f30 100%)"
            : "radial-gradient(ellipse at 60% 40%, rgba(197,160,89,0.18), #170d14 60%)",
      }}
    />
  );
}
