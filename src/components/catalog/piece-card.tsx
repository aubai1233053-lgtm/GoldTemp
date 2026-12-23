import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useId, type CSSProperties } from "react";
import { PieceCardArch } from "@/components/catalog/piece-card-arch";
import { pick, type Locale } from "@/i18n/config";
import type { PieceDTO } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Local copy until the dictionaries carry it (t.ui.view has the same words). */
const COPY = {
  ar: { view: "عرض" },
  en: { view: "View" },
} as const;

type PieceCardProps = {
  piece: PieceDTO;
  locale: Locale;
  sizes?: string;
  className?: string;
  /** Show the short description under the title. */
  showDescription?: boolean;
  referenceLabel: string;
  /** Position in its list: staggers the entrance across a row (no number is shown). */
  index?: number;
  /** Load immediately (cards visible above the fold). */
  eager?: boolean;
  /** Seconds before the arch opens; defaults to a stagger derived from `index`. */
  delay?: number;
  /** Label of the cursor disc over the card (defaults to "View" / "عرض"). */
  viewLabel?: string;
  /** "arrive": landing in a filtered result in view — shown at once, no scroll reveal (PieceCardArch). */
  entrance?: "reveal" | "arrive";
  /** While set, one band of light runs round the arch — again each time the value changes. */
  gild?: number;
  /**
   * "card" (default): the arch with a short label under it. "feature": the lead of a small collection —
   * a larger arch with its label set beside it (below it on phones), the whole description and a
   * call to read more (`ctaLabel`). Layout in catalog.css ("The lead").
   */
  layout?: "card" | "feature";
  /** Words of the feature's call to read more (e.g. "View details"); feature layout only. */
  ctaLabel?: string;
};

/**
 * A jewelry piece presented like an exhibition label: the photograph in a pointed arch whose gold line
 * draws as it opens, then a restrained caption — collection, title, reference. Server-compatible: the
 * moving parts live in the client PieceCardArch.
 */
export function PieceCard({
  piece,
  locale,
  sizes = "(min-width: 1536px) 440px, (min-width: 1024px) 29vw, (min-width: 640px) 45vw, 80vw",
  className,
  showDescription = true,
  referenceLabel,
  index,
  eager = false,
  delay,
  viewLabel,
  entrance,
  gild,
  layout = "card",
  ctaLabel,
}: PieceCardProps) {
  const image = piece.images[0];
  const title = pick(locale, piece.titleAr, piece.titleEn);
  const category = piece.collection ? pick(locale, piece.collection.nameAr, piece.collection.nameEn) : null;
  const description = pick(locale, piece.descriptionAr, piece.descriptionEn);
  const alt = image ? pick(locale, image.altAr, image.altEn) || title : title;
  const revealDelay = delay ?? (typeof index === "number" ? (index % 3) * 0.12 : 0);
  const feature = layout === "feature";
  const withDescription = Boolean(showDescription && description);
  const withCta = Boolean(feature && ctaLabel);

  /*
   * The link is named by the label as it reads on screen — collection, reference, title (then the
   * description and the call to read more where they show) — so the name holds every visible word, as
   * speech input expects, without the photograph's long description that the content would add.
   */
  const uid = useId();
  const ids = { collection: `${uid}c`, ref: `${uid}r`, title: `${uid}t`, desc: `${uid}d`, cta: `${uid}a` };
  const labelledBy = [
    category && ids.collection,
    piece.referenceNumber && ids.ref,
    ids.title,
    withDescription && ids.desc,
    withCta && ids.cta,
  ]
    .filter(Boolean)
    .join(" ");

  const arch = (
    <PieceCardArch
      slug={piece.slug}
      src={image?.url ?? null}
      alternate={piece.images[1]?.url}
      alt={alt}
      sizes={sizes}
      eager={eager}
      delay={revealDelay}
      entrance={entrance}
      gildKey={gild}
    />
  );

  return (
    <article
      className={cn("piece-card", feature && "piece-card--feature", className)}
      style={{ "--pc-delay": `${revealDelay}s` } as CSSProperties}
    >
      <Link
        href={`/${locale}/jewelry/${piece.slug}`}
        className={cn("pc-link group", feature ? "pc-feature" : "block")}
        aria-labelledby={labelledBy}
        data-cursor="view"
        data-cursor-label={viewLabel ?? COPY[locale].view}
      >
        {feature ? <div className="pc-feature-media">{arch}</div> : arch}
        {/* The {" "} between the label's parts render nothing (they sit between blocks / flex items) but
            keep the words apart in the page's plain text, which checks of the link's name compare it to. */}
        <div className={cn("pc-caption", feature && "pc-feature-caption")} data-reveal="">
          {(category || piece.referenceNumber) && (
            <div className="pc-meta">
              {category && (
                <p id={ids.collection} className="pc-collection">
                  {category}
                </p>
              )}{" "}
              {piece.referenceNumber && (
                <p className="pc-ref" title={referenceLabel}>
                  <span className="sr-only">{referenceLabel}: </span>
                  <span id={ids.ref} dir="ltr">
                    {piece.referenceNumber}
                  </span>
                </p>
              )}
            </div>
          )}{" "}
          <h3 id={ids.title} className="pc-title">
            {title}
          </h3>{" "}
          {withDescription && (
            <p id={ids.desc} className="pc-desc">
              {description}
            </p>
          )}{" "}
          {withCta && (
            <span id={ids.cta} aria-hidden="true" className="pc-cta">
              {ctaLabel}
              <ArrowRight className="size-4 rtl:-scale-x-100" strokeWidth={1.4} />
            </span>
          )}
        </div>
      </Link>
    </article>
  );
}
