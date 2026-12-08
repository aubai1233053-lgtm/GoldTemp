import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { GemMark } from "@/components/brand/logo";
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
  /** Tailwind height classes for the image area. */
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
      className={cn("group relative block overflow-hidden bg-ink-2", heightClass, className)}
    >
      {cover ? (
        <Image
          src={cover.url}
          alt={alt}
          fill
          sizes={sizes}
          quality={80}
          className="object-cover transition-transform duration-[1.8s] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.07]"
        />
      ) : (
        <GemMark className="absolute inset-0 m-auto size-28 text-gold/15 transition-colors duration-700 group-hover:text-gold/30" strokeWidth={0.6} />
      )}
      <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-ink via-ink/35 to-ink/5 transition-opacity duration-700 group-hover:opacity-90" />
      {/* Keeps the index and count legible over light photographs */}
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-ink/70 to-transparent" />
      <div aria-hidden="true" className="absolute inset-3 border border-gold/0 transition-colors duration-700 group-hover:border-gold/35 sm:inset-4" />

      <div className="absolute inset-x-0 top-0 flex items-center justify-between p-6 sm:p-8">
        <span className="font-display text-lg text-gold-light/90">{String(index + 1).padStart(2, "0")}</span>
        <span className="text-[0.65rem] tracking-[0.24em] text-ivory/75 uppercase [:lang(ar)_&]:text-xs [:lang(ar)_&]:tracking-normal">
          {countLabel}
        </span>
      </div>

      <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8 lg:p-10">
        <h3 className="display text-4xl text-ivory sm:text-5xl [:lang(ar)_&]:text-4xl">{name}</h3>
        {description && (
          <p className="mt-4 line-clamp-2 max-w-md text-sm leading-relaxed text-ivory/70 transition-all duration-700 lg:translate-y-3 lg:opacity-0 lg:group-hover:translate-y-0 lg:group-hover:opacity-100">
            {description}
          </p>
        )}
        <span className="mt-6 inline-flex items-center gap-3 text-[0.7rem] tracking-[0.26em] text-gold-light uppercase [:lang(ar)_&]:text-sm [:lang(ar)_&]:tracking-normal">
          {exploreLabel}
          <ArrowUpRight
            className="size-4 transition-transform duration-500 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5"
            aria-hidden="true"
          />
        </span>
      </div>
    </Link>
  );
}
