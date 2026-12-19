"use client";

import { useMotionValueEvent, useScroll, type UseScrollOptions } from "motion/react";
import { useEffect, useMemo, useRef, type CSSProperties } from "react";
import { cn, paragraphs } from "@/lib/utils";

export type ScrollFillProps = {
  /** Plain text; blank lines separate paragraphs. */
  text: string;
  className?: string;
  /** Opacity of words not yet reached. Default 0.18. */
  from?: number;
  /** Scroll range of the fill (Motion `useScroll` offset). Default: from the block's top at 85% of the
   *  viewport until its bottom reaches the middle. */
  offset?: UseScrollOptions["offset"];
};

const DEFAULT_OFFSET: UseScrollOptions["offset"] = ["start 0.85", "end 0.5"];

/**
 * Paragraph(s) whose words brighten one by one as the block scrolls through the viewport, like
 * reading under a moving light. A single scroll progress value is written to `--sf-fill` on the
 * container; each word's opacity is derived from it in CSS (`motion-type.css`), so scrolling
 * re-renders nothing. Server HTML is already in the dim state; without JavaScript every word is
 * fully visible (`data-reveal`), and reduced motion shows the text fully lit.
 */
export function ScrollFill({ text, className, from = 0.18, offset = DEFAULT_OFFSET }: ScrollFillProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset });
  // Page progress: a block too close to the end of the page to reach its end offset still fills.
  const { scrollYProgress: pageProgress } = useScroll();

  const write = () => {
    const el = ref.current;
    if (!el) return;
    const root = document.documentElement;
    const atEnd = pageProgress.get() > 0.995 || root.scrollHeight <= window.innerHeight + 1;
    const fill = atEnd ? 1 : scrollYProgress.get();
    el.style.setProperty("--sf-fill", fill.toFixed(4));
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
