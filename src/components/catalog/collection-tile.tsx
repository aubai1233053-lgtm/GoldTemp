"use client";

import Image from "next/image";
import Link from "next/link";
import { BrandMark } from "@/components/brand/logo";
import { pick, type Locale } from "@/i18n/config";
import type { CollectionDTO, StoredImage } from "@/lib/types";
import { cn } from "@/lib/utils";

type CollectionTileProps = {
  collection: CollectionDTO;
  locale: Locale;
  index: number;
  cover: StoredImage | null;
  exploreLabel: string;
  countLabel: string;
  sizes: string;
  className?: string;
  heightClass?: string;
};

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

  return (
    <Link
      href={`/${locale}/collections/${collection.slug}`}
      className={cn("group relative block overflow-hidden bg-ink-2 focus-visible:outline-offset-4", heightClass, className)}
    >
      {cover ? (
        <Image
          src={cover.url}
          alt={alt}
          fill
          sizes={sizes}
          quality={80}
          className="object-cover transition-transform duration-[1.15s] ease-[cubic-bezier(0.22,1,0.36,1)] will-change-transform group-hover:scale-[1.07] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        />
      ) : (
        <span className="absolute inset-0 m-auto size-24 opacity-40 transition-opacity duration-500 group-hover:opacity-70">
          <BrandMark />
        </span>
      )}

      <div
        aria-hidden="true"
        className="absolute inset-0 bg-ink/20 transition-colors duration-700 ease-out group-hover:bg-ink/65 touch:bg-ink/30"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-[color-mix(in_oklab,var(--color-gold)_22%,var(--color-ink))] via-ink/25 to-transparent opacity-40 transition-opacity duration-700 group-hover:opacity-100 touch:opacity-100"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-0 shadow-[inset_0_0_0_1px_transparent] transition-[opacity,box-shadow] duration-700 group-hover:opacity-100 group-hover:shadow-[inset_0_0_0_1px_color-mix(in_oklab,var(--color-gold)_40%,transparent)]"
      />

      <div className="absolute inset-x-0 top-0 z-[1] flex items-center justify-between p-6 sm:p-8">
        <span className="inline-flex items-center font-sans text-[0.65rem] tracking-[0.16em] text-gold tabular-nums uppercase">
          {index + 1}
        </span>
        <span className="inline-flex items-center text-[0.65rem] tracking-[0.16em] text-ivory/65 uppercase transition-colors duration-500 group-hover:text-ivory/90 touch:text-ivory/90 [:lang(ar)_&]:text-xs [:lang(ar)_&]:tracking-normal">
          {countLabel}
        </span>
      </div>

      <div className="absolute inset-x-0 bottom-0 z-[1] p-6 sm:p-8 lg:p-10">
        <h3 className="display text-3xl text-ivory transition-colors duration-500 group-hover:text-gold-light sm:text-4xl lg:text-5xl [:lang(ar)_&]:text-3xl">
          {name}
        </h3>
        <div className="translate-y-3 opacity-0 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] delay-75 group-hover:translate-y-0 group-hover:opacity-100 touch:translate-y-0 touch:opacity-100 motion-reduce:translate-y-0 motion-reduce:opacity-100 motion-reduce:transition-none">
          {description && (
            <p className="mt-3 line-clamp-2 max-w-md text-sm leading-relaxed text-ivory/75">{description}</p>
          )}
          <span className="mt-4 inline-flex items-center gap-3 text-[0.7rem] tracking-[0.16em] text-gold uppercase [:lang(ar)_&]:text-sm [:lang(ar)_&]:tracking-normal">
            {exploreLabel}
            <span
              aria-hidden="true"
              className="block h-px w-0 bg-gold transition-[width] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] delay-150 group-hover:w-8 touch:w-8"
            />
          </span>
        </div>
      </div>
    </Link>
  );
}
