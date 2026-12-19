"use client";

import type { ReactNode } from "react";

export type MagneticProps = {
  children: ReactNode;
  /** 0–1: how far the element follows the pointer. Default 0.3. */
  strength?: number;
  className?: string;
};

/** STUB — wraps a button/link so it leans toward the pointer. */
export function Magnetic({ children, className }: MagneticProps) {
  return <span className={className ?? "inline-flex"}>{children}</span>;
}
