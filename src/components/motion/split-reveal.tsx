"use client";

import { createElement } from "react";
import { Emphasis } from "@/components/ui/typography";

export type SplitRevealProps = {
  /** Text; *words in asterisks* get the molten emphasis. */
  text: string;
  as?: "h1" | "h2" | "h3" | "p" | "span" | "div";
  /** Words rise from behind a mask. "line" groups words per rendered line. Never splits Arabic into letters. */
  by?: "word" | "line";
  /** "load": play on mount. "view": play when scrolled into view. Default "view". */
  trigger?: "load" | "view";
  delay?: number;
  stagger?: number;
  className?: string;
  emClassName?: string;
  id?: string;
  style?: React.CSSProperties;
};

/** STUB — headline that rises word by word (or line by line) from behind a mask. */
export function SplitReveal({ text, as = "h2", className, emClassName, id, style }: SplitRevealProps) {
  return createElement(as, { className, id, style }, <Emphasis text={text} emClassName={emClassName} />);
}
