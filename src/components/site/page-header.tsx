import Image from "next/image";
import type { ReactNode } from "react";
import { Emphasis, Eyebrow } from "@/components/ui/typography";
import type { StoredImage } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Editorial page opening used by inner pages. With an image it becomes a cinematic banner. */
export function PageHeader({
  eyebrow,
  title,
  intro,
  image,
  imageAlt = "",
  children,
  className,
  compact = false,
}: {
  eyebrow: string;
  title: string;
  intro?: string;
  image?: StoredImage | null;
  imageAlt?: string;
  children?: ReactNode;
  className?: string;
  /** Tighter vertical rhythm for dense pages (e.g. contact). */
  compact?: boolean;
}) {
  return (
    <header
      className={cn(
        "grain relative isolate overflow-hidden",
        image
          ? "flex min-h-[72svh] items-end pt-40 pb-20 sm:pb-24"
          : compact
            ? "pt-32 pb-10 sm:pt-36 sm:pb-12"
            : "pt-40 pb-14 sm:pt-48 sm:pb-16",
        className,
      )}
    >
      {image ? (
        <>
          <Image
            src={image.url}
            alt={imageAlt}
            fill
            preload
            sizes="100vw"
            quality={80}
            className="-z-10 object-cover"
          />
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-ink via-ink/65 to-ink/35" />
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-ink/75 to-transparent rtl:bg-gradient-to-l" />
        </>
      ) : (
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,color-mix(in_oklab,var(--color-gold)_12%,transparent),transparent_60%)]"
        />
      )}
      <div className="shell">
        <div className={cn("max-w-3xl", compact && "max-w-2xl")}>
          <div className="animate-fade-up" style={{ animationDelay: "0.1s" }}>
            <Eyebrow>{eyebrow}</Eyebrow>
          </div>
          <h1
            className={cn(
              "display animate-fade-up mt-6 text-ivory",
              compact ? "text-4xl sm:text-5xl" : "mt-7 text-4xl sm:text-6xl lg:text-7xl",
            )}
            style={{ animationDelay: "0.25s" }}
          >
            <Emphasis text={title} />
          </h1>
          {intro && (
            <p
              className={cn(
                "animate-fade-up max-w-xl leading-[1.75] text-ivory/75 [:lang(ar)_&]:leading-[1.9]",
                compact ? "mt-4 text-sm sm:text-base" : "mt-7 text-base sm:text-lg [:lang(ar)_&]:text-lg",
              )}
              style={{ animationDelay: "0.45s" }}
            >
              {intro}
            </p>
          )}
          {children}
        </div>
      </div>
    </header>
  );
}
