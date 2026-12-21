"use client";

import { useEffect } from "react";
import { markPageHydrated } from "./page-ready";

/**
 * Tells the intro loader that the page around it is interactive. Rendered last in every page's own
 * content (inside its Suspense boundary where it has one): React hydrates the shell, the page and
 * whatever a boundary holds in separate passes, so only something inside the content knows. A page
 * without it keeps the loader up until its cap.
 */
export function PageHydrated() {
  useEffect(markPageHydrated, []);
  return null;
}
