import type { Locale } from "@/i18n/config";
import { cn } from "@/lib/utils";

/** Geometric gem monogram drawn with fine gold strokes. */
export function GemMark({ className, strokeWidth = 1 }: { className?: string; strokeWidth?: number }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" focusable="false" className={className}>
      <g stroke="currentColor" strokeWidth={strokeWidth} strokeLinejoin="round" strokeLinecap="round">
        {/* outline */}
        <path d="M15 11h18l9 9-18 19L6 20l9-9Z" />
        {/* girdle */}
        <path d="M6 20h36" />
        {/* crown facets */}
        <path d="M15 11l4 9 5-9 5 9 4-9" />
        {/* pavilion facets */}
        <path d="M19 20l5 19 5-19" />
      </g>
    </svg>
  );
}

type LogoProps = {
  locale: Locale;
  className?: string;
  size?: "sm" | "md" | "lg";
  /** Hide the gem mark (e.g. when space is tight). */
  markOnly?: boolean;
};

export function Logo({ locale, className, size = "md", markOnly = false }: LogoProps) {
  const isAr = locale === "ar";
  const markSize = size === "lg" ? "size-14" : size === "sm" ? "size-8" : "size-10";

  return (
    <span className={cn("inline-flex items-center gap-3 text-ivory", className)}>
      <GemMark className={cn(markSize, "shrink-0 text-gold")} strokeWidth={size === "lg" ? 0.9 : 1.1} />
      {!markOnly &&
        (isAr ? (
          <span className="flex flex-col leading-none">
            <span
              className={cn(
                "font-arabic font-light text-gold",
                size === "lg" ? "text-base" : "text-[0.7rem] sm:text-xs",
              )}
            >
              مجوهرات
            </span>
            <span
              className={cn(
                "mt-1 font-arabic font-medium text-ivory",
                size === "lg" ? "text-3xl" : size === "sm" ? "text-base" : "text-lg sm:text-xl",
              )}
            >
              محمد الخفاجي
            </span>
          </span>
        ) : (
          <span className="flex flex-col leading-none">
            <span
              className={cn(
                "font-display font-medium uppercase tracking-[0.18em] text-ivory",
                size === "lg" ? "text-2xl" : size === "sm" ? "text-[0.8rem]" : "text-[0.9rem] sm:text-base",
              )}
            >
              Mohammed Al-Khafaji
            </span>
            <span
              className={cn(
                "mt-1.5 flex items-center gap-2 font-sans font-normal uppercase text-gold",
                size === "lg" ? "text-xs tracking-[0.5em]" : "text-[0.55rem] tracking-[0.55em]",
              )}
            >
              <span className="h-px w-4 bg-gold/50" aria-hidden="true" />
              Jewelry
              <span className="h-px w-4 bg-gold/50" aria-hidden="true" />
            </span>
          </span>
        ))}
    </span>
  );
}
