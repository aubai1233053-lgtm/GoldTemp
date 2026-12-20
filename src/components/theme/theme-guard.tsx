"use client";

import { useLayoutEffect } from "react";

const KEY = "khafaji-theme";

/** Adds the stored or system theme class when neither is present. Never overrides an explicit choice. */
function ensureThemeClass() {
  const root = document.documentElement;
  if (root.classList.contains("light") || root.classList.contains("dark")) return;
  let stored: string | null = null;
  try {
    stored = localStorage.getItem(KEY);
  } catch {
    /* storage blocked — fall back to the system preference */
  }
  const theme =
    stored === "light" || stored === "dark"
      ? stored
      : window.matchMedia("(prefers-color-scheme: light)").matches
        ? "light"
        : "dark";
  root.classList.add(theme);
}

/**
 * Safety net for the theme boot script: some renders (the not-found boundary, a language switch that
 * remounts the root layout) re-create the <html> class list after the boot script ran, or render with no
 * boot script at all, which silently dropped the light theme. Re-applies it. A layout effect and a
 * MutationObserver (a microtask) both run before the browser paints, so the wrong theme never shows.
 */
export function ThemeGuard() {
  useLayoutEffect(() => {
    ensureThemeClass();
    const observer = new MutationObserver(ensureThemeClass);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);
  return null;
}
