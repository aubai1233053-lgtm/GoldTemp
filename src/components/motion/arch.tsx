"use client";

import Image from "next/image";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Arch path in objectBoundingBox units (0–1) for SVG <clipPath clipPathUnits="objectBoundingBox">.
 * flatten 0 = pointed Abbasid arch, 1 = plain rectangle. spring = height of the arch's curve as a
 * fraction of the box height.
 */
export function archPath(flatten = 0, spring = 0.36): string {
  const s = spring * (1 - flatten);
  const k = 1 - flatten;
  return `M0,1 L0,${s} C0,${s * 0.42} ${0.3 * k},${s * 0.12} 0.5,0 C${1 - 0.3 * k},${s * 0.12} 1,${s * 0.42} 1,${s} L1,1 Z`;
}

export type ArchFrameProps = {
  children: ReactNode;
  className?: string;
  /** Thin gold line tracing the arch. Default true. */
  outline?: boolean;
  /** How the arch opens: when scrolled into view, on mount, or never animated. Default "view". */
  reveal?: "view" | "load" | "none";
  delay?: number;
  /** Image drift inside the frame while scrolling, as a fraction of the frame height (e.g. 0.08). */
  parallax?: number;
  shape?: "pointed" | "round";
};

/** STUB — frame whose top is a pointed arch. Size it with className (aspect ratio or height). */
export function ArchFrame({ children, className, shape = "pointed" }: ArchFrameProps) {
  return (
    <div
      className={cn("relative overflow-hidden", className)}
      style={{ borderRadius: shape === "round" ? "999px 999px 0 0" : "45% 45% 0 0 / 28% 28% 0 0" }}
    >
      {children}
    </div>
  );
}

export type ArchImageProps = Omit<ArchFrameProps, "children"> & {
  src: string;
  alt: string;
  sizes: string;
  quality?: number;
  preload?: boolean;
  imgClassName?: string;
  children?: ReactNode;
};

/** STUB — next/image photograph inside an ArchFrame. */
export function ArchImage({ src, alt, sizes, quality = 80, preload, imgClassName, children, ...frame }: ArchImageProps) {
  return (
    <ArchFrame {...frame}>
      <Image src={src} alt={alt} fill sizes={sizes} quality={quality} preload={preload || undefined} className={cn("object-cover", imgClassName)} />
      {children}
    </ArchFrame>
  );
}
