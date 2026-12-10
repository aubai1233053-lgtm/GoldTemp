import Image from "next/image";
import type { Locale } from "@/i18n/config";
import { cn } from "@/lib/utils";

/** Official brand emblem — transparent gold mark (no plate). */
export function BrandMark({ className, priority = false }: { className?: string; priority?: boolean }) {
  return (
    <Image
      src="/brand/logo.png"
      alt=""
      width={640}
      height={640}
      priority={priority}
      unoptimized
      className={cn("h-full w-full object-contain bg-transparent", className)}
      aria-hidden="true"
    />
  );
}

/** Geometric gem monogram — decorative watermark uses. */
export function GemMark({ className, strokeWidth = 1 }: { className?: string; strokeWidth?: number }) {
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" focusable="false" className={className}>
      <g stroke="currentColor" strokeWidth={strokeWidth} strokeLinejoin="round" strokeLinecap="round">
        <path d="M15 11h18l9 9-18 19L6 20l9-9Z" />
        <path d="M6 20h36" />
        <path d="M15 11l4 9 5-9 5 9 4-9" />
        <path d="M19 20l5 19 5-19" />
      </g>
    </svg>
  );
}

type LogoProps = {
  locale: Locale;
  className?: string;
  size?: "sm" | "md" | "lg";
  /** Emblem only (navbar / loader). */
  markOnly?: boolean;
};

export function Logo({ locale, className, size = "md", markOnly = true }: LogoProps) {
  const isAr = locale === "ar";
  const markSize = size === "lg" ? "size-[4.5rem]" : size === "sm" ? "size-10" : "size-12";

  if (markOnly) {
    return (
      <span className={cn("inline-flex shrink-0 items-center justify-center", markSize, className)}>
        <BrandMark priority={size !== "sm"} />
      </span>
    );
  }

  return (
    <span className={cn("inline-flex items-center gap-3 text-ivory", className)}>
      <span className={cn("inline-flex shrink-0", markSize)}>
        <BrandMark />
      </span>
      {isAr ? (
        <span className="flex flex-col leading-none">
          <span className={cn("font-sans font-light text-gold", size === "lg" ? "text-base" : "text-[0.7rem] sm:text-xs")}>
            مجوهرات
          </span>
          <span
            className={cn(
              "mt-1 font-display text-ivory",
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
              "font-display font-medium uppercase tracking-[0.14em] text-ivory",
              size === "lg" ? "text-2xl" : size === "sm" ? "text-[0.8rem]" : "text-[0.9rem] sm:text-base",
            )}
          >
            Mohammed Al-Khafaji
          </span>
          <span
            className={cn(
              "mt-1.5 flex items-center gap-2 font-sans font-normal uppercase text-gold",
              size === "lg" ? "text-xs tracking-[0.35em]" : "text-[0.55rem] tracking-[0.38em]",
            )}
          >
            <span className="h-px w-4 bg-gold/50" aria-hidden="true" />
            Fine Gold &amp; Jewelry
            <span className="h-px w-4 bg-gold/50" aria-hidden="true" />
          </span>
        </span>
      )}
    </span>
  );
}
