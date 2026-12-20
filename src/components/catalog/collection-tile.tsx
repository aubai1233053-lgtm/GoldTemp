"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { BrandMark } from "@/components/brand/logo";
import { ArchFrame } from "@/components/motion/arch";
import { pick, type Locale } from "@/i18n/config";
import type { CollectionDTO, StoredImage } from "@/lib/types";
import { cn } from "@/lib/utils";

/** Local copy until the dictionaries carry it (same word as the homepage colonnade's cursor). */
const COPY = {
  ar: { cursor: "استكشف" },
  en: { cursor: "Explore" },
} as const;

type CollectionTileProps = {
  collection: CollectionDTO;
  locale: Locale;
  /** Position in its list: staggers the entrance (no number is shown). */
  index: number;
  cover: StoredImage | null;
  exploreLabel: string;
  countLabel: string;
  sizes: string;
  className?: string;
  /** Height of the arch (its width comes from the container). Prefer portrait proportions. */
  heightClass?: string;
};

/**
 * A collection as a tall pointed arch, like one bay of the homepage colonnade: the photograph inside,
 * the count and the name standing in the foot of the arch over a plum veil. Hover / focus: the photo
 * settles closer, the line brightens and the description with "Explore collection" opens.
 */
export function CollectionTile({
  collection,
  locale,
  index,
  cover,
  exploreLabel,
  countLabel,
  sizes,
  className,
  heightClass = "h-[26rem] sm:h-[30rem] lg:h-[34rem]",
}: CollectionTileProps) {
  const name = pick(locale, collection.nameAr, collection.nameEn);
  const description = pick(locale, collection.descriptionAr, collection.descriptionEn);
  const alt = cover ? pick(locale, cover.altAr, cover.altEn) || name : name;
  const [loaded, setLoaded] = useState(!cover);

  return (
    <Link
      href={`/${locale}/collections/${collection.slug}`}
      className={cn("ct-link group", className)}
      data-cursor="view"
      data-cursor-label={COPY[locale].cursor}
    >
      <ArchFrame
        className={cn("arch-hover-zoom w-full", heightClass)}
        reveal="view"
        delay={Math.min(index, 4) * 0.08}
        loaded={loaded}
        amount={0.2}
        overlay={
          <>
            <span aria-hidden="true" className="ct-veil" />
            <span aria-hidden="true" className="ct-veil-deep" />
            <div className="ct-caption">
              <p className="ct-count">{countLabel}</p>
              <h3 className="ct-name">{name}</h3>
              <div className="ct-more">
                <div>
                  {description && <p className="ct-desc">{description}</p>}
                  <span className="ct-explore">{exploreLabel}</span>
                </div>
              </div>
            </div>
          </>
        }
      >
        {cover ? (
          <Image
            src={cover.url}
            alt={alt}
            fill
            sizes={sizes}
            quality={80}
            className="object-cover"
            onLoad={() => setLoaded(true)}
            onError={() => setLoaded(true)}
          />
        ) : (
          <span className="absolute inset-x-0 top-[30%] mx-auto block size-20 opacity-40">
            <BrandMark />
          </span>
        )}
      </ArchFrame>
    </Link>
  );
}
