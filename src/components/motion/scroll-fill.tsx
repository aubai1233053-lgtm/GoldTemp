"use client";

import { useMotionValueEvent, useScroll, type UseScrollOptions } from "motion/react";
import { useEffect, useMemo, useRef, type CSSProperties } from "react";
import { cn, paragraphs } from "@/lib/utils";

export type ScrollFillProps = {
  /** Plain text; blank lines separate paragraphs. */
  text: string;
  className?: string;
  /** Opacity of words not yet reached. Default 0.4. Never below the legibility floor in motion-type.css
   *  (0.38 on dark, 0.47 in the light theme), so text that has not lit up yet is still readable. */
  from?: number;
  /** Scroll range of the fill (Motion `useScroll` offset). Default: from the block's top at 90% of the
   *  viewport until its centre reaches 60%, so the whole block is lit by the time it sits where people
   *  read, not only once it has passed the middle of the screen. */
  offset?: UseScrollOptions["offset"];
};

const DEFAULT_OFFSET: UseScrollOptions["offset"] = ["start 0.9", "center 0.6"];

/**
 * Paragraph(s) whose words brighten one by one as the block scrolls through the viewport, like
 * reading under a moving light. A single scroll progress value is written to `--sf-fill` on the
 * container; each word's opacity is derived from it in CSS (`motion-type.css`), so scrolling
 * re-renders nothing. Server HTML is already in the dim state; without JavaScript every word is
 * fully visible (`data-reveal`), and reduced motion shows the text fully lit.
 */
export function ScrollFill({ text, className, from = 0.4, offset = DEFAULT_OFFSET }: ScrollFillProps) {
  const ref = useRef<HTMLDivElement>(null);
  const last = useRef("");
  const { scrollYProgress } = useScroll({ target: ref, offset });
  // Page progress: a block too close to the end of the page to reach its end offset still fills.
  const { scrollYProgress: pageProgress } = useScroll();

  const write = () => {
    const el = ref.current;
    if (!el) return;
    const root = document.documentElement;
    const atEnd = pageProgress.get() > 0.995 || root.scrollHeight <= window.innerHeight + 1;
    const fill = (atEnd ? 1 : scrollYProgress.get()).toFixed(3);
    // Page progress changes on every scroll frame, the fill mostly does not (block off screen, or
    // already lit): a write restyles every word, so only write a new value.
    if (fill === last.current) return;
    last.current = fill;
    el.style.setProperty("--sf-fill", fill);
  };

  useMotionValueEvent(scrollYProgress, "change", write);
  useMotionValueEvent(pageProgress, "change", write);

  useEffect(() => {
    // Hydrated: the CSS failsafe is no longer needed; paint the current position straight away.
    ref.current?.removeAttribute("data-fill-pending");
    write();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount only; `write` reads live values.
  }, []);

  const { blocks, count } = useMemo(() => {
    let index = 0;
    const blocks = paragraphs(text).map((p) =>
      p
        .split(/(\s+)/)
        .filter(Boolean)
        .map((token) => (/^\s+$/.test(token) ? token : { word: token, index: index++ })),
    );
    return { blocks, count: index };
  }, [text]);

  return (
    <div
      ref={ref}
      className={cn("scroll-fill", className)}
      data-fill-pending=""
      style={{ "--sf-from": from, "--sf-n": count } as CSSProperties}
    >
      {blocks.map((tokens, p) => (
        <p key={p}>
          {tokens.map((token, t) =>
            typeof token === "string" ? (
              token
            ) : (
              <span key={t} className="sf-word" data-reveal="" style={{ "--sf-i": token.index } as CSSProperties}>
                {token.word}
              </span>
            ),
          )}
        </p>
      ))}
    </div>
  );
}
