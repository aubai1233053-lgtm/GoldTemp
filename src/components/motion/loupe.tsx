"use client";

import type { ReactNode } from "react";

export type LoupeProps = {
  /** Full-resolution source of the photograph shown inside the lens. */
  src: string;
  children: ReactNode;
  /** Magnification. Default 2.5. */
  zoom?: number;
  /** Lens diameter in px. Default 190. */
  size?: number;
  className?: string;
  disabled?: boolean;
};

/** STUB — jeweler's loupe: a round lens that magnifies the photo under a fine pointer. */
export function Loupe({ children, className }: LoupeProps) {
  return <div className={className ?? "relative h-full w-full"}>{children}</div>;
}
