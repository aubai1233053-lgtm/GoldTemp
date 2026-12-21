"use client";

import { useEffect, useState } from "react";
import { LOADER_FAILSAFE_MS, LOADER_OPENING_ATTR, LOADER_SEEN_ATTR } from "./page-loader-boot";

/** Fired on window when the intro loader starts opening onto the page. */
export const LOADER_EXIT_EVENT = "khafaji:loader-exit";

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
 * as soon as it starts opening (immediately for returning visitors). A fallback timer, just after the
 * loader's own failsafe, guarantees the page never waits forever.
 */
export function useLoaderGate(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const go = () => setReady(true);
    if (isLoaderGone()) {
      const id = requestAnimationFrame(go);
      return () => cancelAnimationFrame(id);
    }
    window.addEventListener(LOADER_EXIT_EVENT, go, { once: true });
    const timer = window.setTimeout(go, Math.max(LOADER_FAILSAFE_MS + 200 - performance.now(), 0));
    return () => {
      window.removeEventListener(LOADER_EXIT_EVENT, go);
      window.clearTimeout(timer);
    };
  }, []);
  return ready;
}
