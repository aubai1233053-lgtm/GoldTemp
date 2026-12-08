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
}: {
  eyebrow: string;
  title: string;
  intro?: string;
  image?: StoredImage | null;
  imageAlt?: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <header
      className={cn(
        "grain relative isolate overflow-hidden",
        image ? "flex min-h-[72svh] items-end pt-40 pb-20 sm:pb-24" : "pt-44 pb-16 sm:pt-52 sm:pb-20",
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
            className="-z-10 animate-hero-zoom object-cover"
          />
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-ink via-ink/60 to-ink/40" />
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-ink/80 to-transparent rtl:bg-gradient-to-l" />
        </>
      ) : (
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,rgba(198,161,91,0.09),transparent_60%)]" />
      )}
      <div className="shell">
        <div className="max-w-4xl">
          <div className="animate-fade-up" style={{ animationDelay: "0.1s" }}>
            <Eyebrow>{eyebrow}</Eyebrow>
          </div>
          <h1
            className="display animate-fade-up mt-8 text-5xl text-ivory sm:text-7xl lg:text-8xl"
            style={{ animationDelay: "0.25s" }}
          >
            <Emphasis text={title} />
          </h1>
          {intro && (
            <p
              className="animate-fade-up mt-8 max-w-2xl text-base leading-relaxed text-ivory/75 sm:text-lg [:lang(ar)_&]:text-lg"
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
