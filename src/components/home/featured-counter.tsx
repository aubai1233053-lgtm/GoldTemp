import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

const DIGITS = "0123456789".split("");

/** Two-digit (or wider) number whose digits roll like an odometer when it changes. Decorative. */
function Odometer({ value, width }: { value: number; width: number }) {
  const text = String(Math.max(0, Math.round(value))).padStart(width, "0");
  return (
    <span className="fs-odo">
      {text.split("").map((digit, i) => (
        <span key={i} className="fs-odo-slot">
          <span className="fs-odo-reel" style={{ "--d": digit } as CSSProperties}>
            {DIGITS.map((d) => (
              <span key={d}>{d}</span>
            ))}
          </span>
        </span>
      ))}
    </span>
  );
}

/**
 * "03 / 10": the piece in focus and the number of pieces, in Bodoni numerals (Latin digits in both
 * languages, like the rest of the site). Purely visual — the list itself tells assistive technology
 * how many pieces there are — so it is hidden from it.
 */
export function FeaturedCounter({
  current,
  total,
  className,
  size,
  totalSize,
}: {
  /** 1-based. */
  current: number;
  total: number;
  className?: string;
  /** Font size of the rolling number (CSS length). */
  size?: string;
  /** Font size of "/ 10". */
  totalSize?: string;
}) {
  const width = Math.max(2, String(total).length);
  return (
    <div
      aria-hidden="true"
      data-featured-counter=""
      data-index={current}
      className={cn("fs-counter", className)}
      style={{ "--fs-odo-size": size, "--fs-total-size": totalSize } as CSSProperties}
    >
      <Odometer value={current} width={width} />
      <span className="fs-counter-total">
        <i>/</i>
        {String(total).padStart(width, "0")}
      </span>
    </div>
  );
}
