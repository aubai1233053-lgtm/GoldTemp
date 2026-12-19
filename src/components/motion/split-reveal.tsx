"use client";

import { Fragment, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useInView } from "motion/react";
import { cn, splitEmphasis } from "@/lib/utils";

export type SplitRevealProps = {
  /** Text; *words in asterisks* get the molten emphasis. */
  text: string;
  as?: "h1" | "h2" | "h3" | "p" | "span" | "div";
  /** Words rise from behind a mask. "line" groups words per rendered line. Never splits Arabic into letters. */
  by?: "word" | "line";
  /** "load": play on mount. "view": play when scrolled into view. Default "view". */
  trigger?: "load" | "view";
  /** Seconds before the first word moves. */
  delay?: number;
  /** Seconds between words (or lines). Default 0.07 per word, 0.14 per line. */
  stagger?: number;
  className?: string;
  emClassName?: string;
  id?: string;
  style?: React.CSSProperties;
  /** Seconds each word (or line) takes to rise. Default 1. */
  duration?: number;
  /** trigger="view": fraction of the element that must be visible. Default 0.2. */
  amount?: number;
  /** trigger="view": play only the first time (default) or every time it comes back into view. */
  once?: boolean;
};

/**
 * "ssr": server HTML, words hidden, CSS failsafe armed. "armed": hydrated, waiting for the trigger.
 * "in": words rise (CSS transitions; reduced motion shows this state at once, from CSS).
 */
type Phase = "ssr" | "armed" | "in";

/** Resolves when the web fonts are ready (so lines and glyph boxes are final), or after `max` ms. */
function fontsReady(max = 1000): Promise<void> {
  if (typeof document === "undefined" || !document.fonts) return Promise.resolve();
  return Promise.race([document.fonts.ready.then(() => undefined), new Promise<void>((done) => setTimeout(done, max))]);
}

/** Gives every word of the same rendered line the same stagger index (`--sr-i`). */
function groupLines(root: HTMLElement) {
  let line = -1;
  let lineTop = Number.NEGATIVE_INFINITY;
  for (const word of root.querySelectorAll<HTMLElement>(".sr-word")) {
    // offsetTop ignores transforms, so hidden (translated) words still report their resting line.
    const top = word.offsetTop;
    if (top > lineTop + word.offsetHeight / 2) {
      line += 1;
      lineTop = top;
    }
    word.style.setProperty("--sr-i", String(line));
  }
}

function Word({ children, index, emIndex }: { children: string; index?: number; emIndex?: number }) {
  const vars = { "--sr-i": index, "--sr-k": emIndex } as CSSProperties;
  return (
    <span className={cn("sr-mask", emIndex !== undefined && "sr-mask--em")}>
      <span className={cn("sr-word", emIndex !== undefined && "sr-word--em")} data-reveal="" style={vars}>
        {children}
      </span>
    </span>
  );
}

type Dir = "ltr" | "rtl";
type Token = { space: true; text: string; em: boolean } | { space: false; text: string; em: boolean; dir: Dir | undefined };

const RTL_LETTER = /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}]/u;
const LETTER = /\p{L}/u;

/** Direction of the first strong (letter) character of a word; undefined for digits/punctuation. */
function strongDir(word: string): Dir | undefined {
  for (const ch of word) {
    if (RTL_LETTER.test(ch)) return "rtl";
    if (LETTER.test(ch)) return "ltr";
  }
  return undefined;
}

/** Words and spaces in reading order, with emphasis and a resolved direction per word. */
function tokenize(text: string): Token[] {
  const tokens: Token[] = [];
  for (const part of splitEmphasis(text)) {
    for (const piece of part.text.split(/(\s+)/)) {
      if (!piece) continue;
      tokens.push(/^\s+$/.test(piece) ? { space: true, text: piece, em: part.em } : { space: false, text: piece, em: part.em, dir: strongDir(piece) });
    }
  }
  // Digits and punctuation join the run they sit in (or the first run, at the very start).
  const words = tokens.filter((t) => !t.space);
  let current = words.find((w) => w.dir)?.dir;
  for (const w of words) {
    if (w.dir) current = w.dir;
    else w.dir = current;
  }
  return tokens;
}

/**
 * Builds the masked words.
 *
 * - Inline-blocks are neutral to the bidi algorithm, so on their own the words of an English phrase on
 *   an Arabic page (or the reverse) would come out in reverse order. Each run of same-direction words
 *   is wrapped in an isolate with an explicit `dir`, which reproduces how the plain text is ordered.
 * - Inside a run, the space after a word lives inside that word's span (kept by `white-space: pre`),
 *   so it is shaped with the word's own font. A lone space between inline-blocks falls back to another
 *   font when the display face does not cover U+0020 (the Arabic-only Ruqaa subset), which made Arabic
 *   word gaps twice as wide. Adjacent inline-blocks still wrap like spaced words.
 * - Emphasis becomes an <em> inside its run (split in two only if it crosses a change of direction).
 */
function buildContent(text: string, emClassName: string | undefined, byLine: boolean): ReactNode[] {
  const tokens = tokenize(text);
  const out: ReactNode[] = [];
  let index = 0;

  // `run` starts and ends with a word; spaces inside it are folded into the preceding word.
  const renderRun = (run: Token[]): ReactNode[] => {
    const words = run.flatMap((t, i) => (t.space ? [] : [{ text: t.text, em: t.em, spaceAfter: run[i + 1]?.space === true }]));
    const nodes: ReactNode[] = [];
    for (let a = 0; a < words.length; ) {
      const em = words[a].em;
      let b = a;
      while (b < words.length && words[b].em === em) b++;
      let emIndex = 0;
      const segment = words.slice(a, b).map((w, k) => (
        <Word key={k} index={byLine ? undefined : index++} emIndex={em ? emIndex++ : undefined}>
          {w.spaceAfter ? `${w.text} ` : w.text}
        </Word>
      ));
      nodes.push(
        em ? (
          <em key={a} className={cn("text-molten italic [:lang(ar)_&]:not-italic", emClassName)}>
            {segment}
          </em>
        ) : (
          <Fragment key={a}>{segment}</Fragment>
        ),
      );
      a = b;
    }
    return nodes;
  };

  for (let i = 0; i < tokens.length; ) {
    const first = tokens[i];
    if (first.space) {
      out.push(first.text); // spaces between runs (or at the edges) stay outside the isolates
      i += 1;
      continue;
    }
    // The run ends at its last word with the same direction; spaces after it belong outside.
    let last = i;
    for (let j = i + 1; j < tokens.length; j++) {
      const t = tokens[j];
      if (t.space) continue;
      if (t.dir !== first.dir) break;
      last = j;
    }
    out.push(
      <span key={i} className="sr-run" dir={first.dir}>
        {renderRun(tokens.slice(i, last + 1))}
      </span>,
    );
    i = last + 1;
  }
  return out;
}

/**
 * Headline that rises word by word (or line by line) from behind a mask. The words stay real text in
 * the element, spaces included (headings keep their semantics, accessible name and copy-paste), and
 * lines wrap normally. Arabic is only ever split at spaces, never into letters. The motion itself is
 * CSS (motion-type.css): transitions with --ease-luxe, a per-word delay, reduced motion → final state.
 */
export function SplitReveal({
  text,
  as = "h2",
  by = "word",
  trigger = "view",
  delay = 0,
  stagger,
  className,
  emClassName,
  id,
  style,
  duration = 1,
  amount = 0.2,
  once = true,
}: SplitRevealProps) {
  const ref = useRef<HTMLElement>(null);
  const [phase, setPhase] = useState<Phase>("ssr");
  const [ready, setReady] = useState(false);
  const inView = useInView(ref, { once, amount });
  const play = ready && (trigger === "load" || inView);

  // Mount: drop the failsafe, wait for fonts, and (line mode) find the lines before anything plays.
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    let alive = true;
    const raf = requestAnimationFrame(() => setPhase((p) => (p === "ssr" ? "armed" : p)));
    void fontsReady().then(() => {
      if (!alive) return;
      if (by === "line") groupLines(root);
      setReady(true);
    });
    // Lines change when the width (or a late font) reflows the text.
    let observer: ResizeObserver | undefined;
    if (by === "line" && typeof ResizeObserver !== "undefined") {
      let width = root.offsetWidth;
      observer = new ResizeObserver(() => {
        if (root.offsetWidth === width) return;
        width = root.offsetWidth;
        groupLines(root);
      });
      observer.observe(root);
    }
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      observer?.disconnect();
    };
  }, [by, text]);

  // Two frames: the hidden state must have been styled once, or a freshly mounted element (client
  // navigation) would jump straight to the end instead of transitioning.
  useEffect(() => {
    let raf = 0;
    if (play) {
      raf = requestAnimationFrame(() => {
        raf = requestAnimationFrame(() => setPhase("in"));
      });
    } else if (!once) {
      raf = requestAnimationFrame(() => setPhase((p) => (p === "in" ? "armed" : p)));
    }
    return () => cancelAnimationFrame(raf);
  }, [play, once]);

  const content = useMemo(() => buildContent(text, emClassName, by === "line"), [text, emClassName, by]);

  const vars = {
    ...style,
    "--sr-delay": `${delay}s`,
    "--sr-stagger": `${stagger ?? (by === "line" ? 0.14 : 0.07)}s`,
    "--sr-dur": `${duration}s`,
  } as CSSProperties;

  const Tag = as;
  return (
    <Tag ref={ref as React.Ref<HTMLHeadingElement>} id={id} className={cn("split-reveal", className)} style={vars} data-split={phase}>
      {content}
    </Tag>
  );
}
