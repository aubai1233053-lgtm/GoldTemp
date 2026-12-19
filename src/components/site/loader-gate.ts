"use client";

import { useEffect, useState } from "react";
import { LOADER_SEEN_ATTR } from "./page-loader-boot";

/** Fired on window when the intro loader starts opening onto the page. */
export const LOADER_EXIT_EVENT = "khafaji:loader-exit";
/** Set on <html> while the loader is opening (before LOADER_SEEN_ATTR is set at the end). */
export const LOADER_OPENING_ATTR = "data-loader-opening";

/** True once nothing covers the page any more (or is about to stop covering it). Client-only. */
export function isLoaderGone(): boolean {
  const root = document.documentElement;
  return (
    root.hasAttribute(LOADER_SEEN_ATTR) ||
    root.hasAttribute(LOADER_OPENING_ATTR) ||
    !document.querySelector("[data-page-loader]")
  );
}

/**
 * Entrance gate for first-screen choreography: false while the intro loader covers the page, true
 * as soon as it starts opening (immediately for returning visitors). A fallback timer guarantees the
 * page never waits forever.
 */
export function useLoaderGate(fallbackMs = 3200): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const go = () => setReady(true);
    if (isLoaderGone()) {
      const id = requestAnimationFrame(go);
      return () => cancelAnimationFrame(id);
    }
    window.addEventListener(LOADER_EXIT_EVENT, go, { once: true });
    const timer = window.setTimeout(go, fallbackMs);
    return () => {
      window.removeEventListener(LOADER_EXIT_EVENT, go);
      window.clearTimeout(timer);
    };
  }, [fallbackMs]);
  return ready;
}
