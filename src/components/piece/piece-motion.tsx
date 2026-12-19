"use client";

import { inView } from "motion/react";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { SplitReveal } from "@/components/motion/split-reveal";
import { isLoaderGone, useLoaderGate } from "@/components/site/loader-gate";
import { cn } from "@/lib/utils";

type PieceRevealProps = {
  children: ReactNode;
  as?: "div" | "dl" | "section";
  /** "load": as soon as the intro loader opens. "view": when scrolled into view (after the loader). */
  trigger?: "load" | "view";
  className?: string;
  style?: CSSProperties;
  id?: string;
  "aria-labelledby"?: string;
};

/**
 * Plays the CSS entrances of its [data-pv] children once (piece.css): rise, fade, ink (unveil from
 * the reading start) and line (hairline drawing in), each delayed by its own --pv-d. The children
 * stay server-rendered; this only flips two attributes, so nothing re-renders. Hidden children
 * carry data-reveal, so they are visible without JavaScript; reduced motion shows them at once.
 */
export function PieceReveal({ children, as: Tag = "div", trigger = "view", className, style, id, ...aria }: PieceRevealProps) {
  const ref = useRef<HTMLElement>(null);
  const gate = useLoaderGate();

  // Mounted: the 5s failsafe is no longer needed.
  useEffect(() => {
    ref.current?.setAttribute("data-armed", "");
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!gate || !el) return;
    const play = () => el.setAttribute("data-play", "");
    if (trigger === "load") {
      play();
      return;
    }
    return inView(el, () => play(), { amount: 0.2 });
  }, [gate, trigger]);

  return (
    <Tag ref={ref as React.Ref<HTMLDivElement & HTMLDListElement>} id={id} className={cn("pv", className)} style={style} {...aria}>
      {children}
    </Tag>
  );
}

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

/**
 * The piece's name rising word by word as the page opens (out of the intro loader on a first visit).
 */
export function PieceTitle({ text, className }: { text: string; className?: string }) {
  const entrance = useEntranceKey();
  return (
    <SplitReveal
      key={entrance}
      as="h1"
      text={text}
      trigger="load"
      delay={0.15}
      stagger={0.085}
      duration={1.15}
      className={className}
    />
  );
}
