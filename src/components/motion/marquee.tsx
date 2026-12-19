"use client";

import type { ReactNode } from "react";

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
};

/** STUB — endless horizontal band; content is duplicated for a seamless loop. */
export function Marquee({ children, className, label }: MarqueeProps) {
  return (
    <div className={className} aria-label={label} role={label ? "region" : undefined}>
      <div className="flex gap-12 overflow-hidden whitespace-nowrap">{children}</div>
    </div>
  );
}
