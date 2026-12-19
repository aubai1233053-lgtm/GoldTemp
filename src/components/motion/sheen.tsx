"use client";

import type { ReactNode } from "react";

export type SheenProps = { children: ReactNode; className?: string; as?: "div" | "span" };

/** STUB — a soft band of light that follows the pointer across a surface (light catching gold). */
export function Sheen({ children, className, as: Tag = "div" }: SheenProps) {
  return <Tag className={className}>{children}</Tag>;
}
