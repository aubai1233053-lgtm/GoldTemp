"use client";

import { paragraphs } from "@/lib/utils";

export type ScrollFillProps = {
  /** Plain text; blank lines separate paragraphs. */
  text: string;
  className?: string;
  /** Opacity of words not yet reached. Default 0.18. */
  from?: number;
};

/** STUB — paragraph whose words brighten one by one as it scrolls through the viewport. */
export function ScrollFill({ text, className }: ScrollFillProps) {
  return (
    <div className={className}>
      {paragraphs(text).map((p, i) => (
        <p key={i}>{p}</p>
      ))}
    </div>
  );
}
