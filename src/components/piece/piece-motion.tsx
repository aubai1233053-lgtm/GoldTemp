"use client";

import { useState } from "react";
import { isLoaderGone, useLoaderGate } from "@/components/site/loader-gate";

/*
 * The piece page's first screen no longer needs JavaScript to play: its entrance is CSS keyframes held
 * by <html>'s loader attributes (piece.css, "First screen"). What stays here is for the gallery wall,
 * whose arches unveil as they scroll into view (ArchImage, JavaScript).
 */

/**
 * Key for a first-screen entrance that must not be spent behind the intro loader: "wait" until the
 * loader starts opening, then "open", so a fresh instance (hidden again) plays as the page appears.
 * Without a loader (returning visitors, client navigation) it stays "wait" and nothing remounts.
 */
export function useEntranceKey(): "wait" | "open" {
  const gate = useLoaderGate();
  // Read once on the client; the server and the hydration render both see gate = false → "wait".
  const [covered] = useState(() => typeof document !== "undefined" && !isLoaderGone());
  return covered && gate ? "open" : "wait";
}
