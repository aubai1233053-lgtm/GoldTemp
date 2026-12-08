import Image from "next/image";
import Link from "next/link";
import { pick, type Locale } from "@/i18n/config";
import type { PieceDTO } from "@/lib/types";
import { cn } from "@/lib/utils";

type PieceCardProps = {
  piece: PieceDTO;
  locale: Locale;
  sizes?: string;
  className?: string;
  /** Show the short description under the title. */
  showDescription?: boolean;
  referenceLabel: string;
  index?: number;
  /** Load immediately (cards visible above the fold). */
  eager?: boolean;
};

/** A jewelry piece presented like an exhibition label: photograph first, restrained caption below. */
export function PieceCard({
  piece,
  locale,
  sizes = "(min-width: 1280px) 30vw, (min-width: 768px) 45vw, 92vw",
  className,
  showDescription = true,
  referenceLabel,
  index,
  eager = false,
}: PieceCardProps) {
  const image = piece.images[0];
  const title = pick(locale, piece.titleAr, piece.titleEn);
  const category = piece.collection ? pick(locale, piece.collection.nameAr, piece.collection.nameEn) : null;
  const description = pick(locale, piece.descriptionAr, piece.descriptionEn);
  const alt = image ? pick(locale, image.altAr, image.altEn) || title : title;

  return (
    <article className={cn("group relative", className)}>
      <Link href={`/${locale}/jewelry/${piece.slug}`} className="block focus-visible:outline-offset-8" aria-label={title}>
        <div className="frame">
          {image && (
            <Image
              src={image.url}
              alt={alt}
              width={image.width}
              height={image.height}
              sizes={sizes}
              quality={80}
              loading={eager ? "eager" : undefined}
              className="h-auto w-full scale-[1.001] transition-transform duration-[1.6s] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.06]"
            />
          )}
          {/* Settles bright studio backgrounds into the dark page */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_45%,rgba(11,11,11,0.38))] mix-blend-multiply"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/60 via-transparent to-transparent opacity-0 transition-opacity duration-700 group-hover:opacity-100"
          />
          {typeof index === "number" && (
            <span
              aria-hidden="true"
              className="absolute top-4 font-display text-sm text-ivory/80 start-4 [text-shadow:0_1px_10px_rgba(0,0,0,0.65)]"
            >
              {String(index + 1).padStart(2, "0")}
            </span>
          )}
        </div>
        <div className="mt-5 flex items-start justify-between gap-4">
          <div className="min-w-0">
            {category && <p className="eyebrow text-[0.62rem] [:lang(ar)_&]:text-xs">{category}</p>}
            <h3 className="mt-2 font-display text-2xl leading-tight text-ivory transition-colors duration-500 group-hover:text-gold-light [:lang(ar)_&]:text-xl [:lang(ar)_&]:font-normal">
              {title}
            </h3>
            {showDescription && description && (
              <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-mist">{description}</p>
            )}
          </div>
          {piece.referenceNumber && (
            <p className="shrink-0 pt-0.5 text-[0.65rem] tracking-[0.2em] text-mist uppercase" title={referenceLabel}>
              <span className="sr-only">{referenceLabel}: </span>
              <span dir="ltr">{piece.referenceNumber}</span>
            </p>
          )}
        </div>
      </Link>
    </article>
  );
}
