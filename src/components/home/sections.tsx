import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { CollectionTile } from "@/components/catalog/collection-tile";
import { PieceCard } from "@/components/catalog/piece-card";
import { GemMark } from "@/components/brand/logo";
import { ImageReveal, Reveal } from "@/components/ui/reveal";
import { Emphasis, Eyebrow, Prose } from "@/components/ui/typography";
import { pick, type Locale } from "@/i18n/config";
import { plural, type Dictionary } from "@/i18n";
import { coverFor } from "@/lib/catalog-helpers";
import type { CollectionDTO, PieceDTO, StoredImage } from "@/lib/types";
import { cn, isSampleImage } from "@/lib/utils";

function imageAlt(locale: Locale, image: StoredImage | null, fallback: string) {
  return image ? pick(locale, image.altAr, image.altEn) || fallback : fallback;
}

/* ------------------------------------------------------------------ */
/* Brand introduction — "The Art of Elegance"                          */
/* ------------------------------------------------------------------ */

export function BrandIntro({
  locale,
  t,
  title,
  text,
  image,
  detailImage,
}: {
  locale: Locale;
  t: Dictionary;
  title: string;
  text: string;
  image: StoredImage | null;
  detailImage: StoredImage | null;
}) {
  return (
    <section id="intro" aria-labelledby="intro-title" className="vitrine relative scroll-mt-24 py-28 sm:py-36 lg:py-44">
      <div className="shell grid items-center gap-16 lg:grid-cols-12 lg:gap-10">
        <div className="relative lg:col-span-6 xl:col-span-6">
          <div aria-hidden="true" className="absolute -top-6 bottom-10 hidden w-[78%] border border-gold/20 start-0 sm:block" />
          <ImageReveal className="relative ms-6 me-10 sm:ms-10 sm:me-16">
            <div className="frame aspect-[4/5]">
              {image && (
                <Image
                  src={image.url}
                  alt={imageAlt(locale, image, title)}
                  fill
                  sizes="(min-width: 1024px) 42vw, 90vw"
                  quality={80}
                  className="object-cover"
                />
              )}
            </div>
          </ImageReveal>
          {detailImage && (
            <Reveal delay={0.3} className="absolute -bottom-12 w-[42%] end-0 sm:-bottom-16">
              <div className="frame aspect-square ring-8 ring-ink">
                <Image
                  src={detailImage.url}
                  alt={imageAlt(locale, detailImage, title)}
                  fill
                  sizes="(min-width: 1024px) 18vw, 40vw"
                  quality={80}
                  className="object-cover"
                />
              </div>
            </Reveal>
          )}
        </div>

        <Reveal className="lg:col-span-5 lg:col-start-8">
          <Eyebrow index="01">{t.home.introEyebrow}</Eyebrow>
          <h2 id="intro-title" className="display mt-8 text-5xl text-ivory sm:text-6xl xl:text-7xl">
            <Emphasis text={title} />
          </h2>
          <Prose text={text} className="mt-10 max-w-lg" />
          <Link href={`/${locale}/about`} className="link-line mt-10 text-[0.72rem] tracking-[0.26em] text-gold-light uppercase [:lang(ar)_&]:text-base [:lang(ar)_&]:tracking-normal">
            {t.hero.story}
            <ArrowUpRight className="size-4 rtl:-scale-x-100" aria-hidden="true" />
          </Link>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Featured collections — asymmetric editorial grid                    */
/* ------------------------------------------------------------------ */

type Row = { items: { collection: CollectionDTO; index: number }[]; spans: string[]; height: string };

/** Lays collections out in alternating rows: wide/narrow, narrow/wide, three equal, then a full-width finale. */
function layoutRows(collections: CollectionDTO[]): Row[] {
  const pattern = [2, 2, 3];
  const rows: Row[] = [];
  let i = 0;
  let p = 0;
  while (i < collections.length) {
    const remaining = collections.length - i;
    let size = pattern[p % pattern.length];
    if (size > remaining) size = remaining;
    const items = collections.slice(i, i + size).map((collection, k) => ({ collection, index: i + k }));
    let spans: string[];
    let height = "h-[26rem] sm:h-[32rem] lg:h-[36rem]";
    if (size === 1) {
      spans = ["lg:col-span-12"];
      height = "h-[26rem] sm:h-[30rem] lg:h-[32rem]";
    } else if (size === 2) {
      spans = p % 2 === 0 ? ["lg:col-span-7", "lg:col-span-5"] : ["lg:col-span-5", "lg:col-span-7"];
    } else {
      spans = ["lg:col-span-4", "lg:col-span-4", "lg:col-span-4"];
      height = "h-[26rem] sm:h-[30rem] lg:h-[30rem]";
    }
    rows.push({ items, spans, height });
    i += size;
    p += 1;
  }
  return rows;
}

export function CollectionsShowcase({
  locale,
  t,
  collections,
  pieces,
}: {
  locale: Locale;
  t: Dictionary;
  collections: CollectionDTO[];
  pieces: PieceDTO[];
}) {
  if (collections.length === 0) return null;
  const rows = layoutRows(collections);

  return (
    <section aria-labelledby="collections-title" className="relative border-t border-line/60 bg-ink py-28 sm:py-36">
      <div className="shell">
        <Reveal className="grid gap-10 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <Eyebrow index="02">{t.home.collectionsEyebrow}</Eyebrow>
            <h2 id="collections-title" className="display mt-8 text-5xl text-ivory sm:text-6xl xl:text-7xl">
              {t.home.collectionsTitle}
            </h2>
          </div>
          <div className="lg:col-span-4 lg:col-start-9">
            <p className="leading-relaxed text-mist [:lang(ar)_&]:text-lg">{t.home.collectionsText}</p>
            <Link href={`/${locale}/collections`} className="link-line mt-6 text-[0.72rem] tracking-[0.26em] text-gold-light uppercase [:lang(ar)_&]:text-base [:lang(ar)_&]:tracking-normal">
              {t.home.viewAllCollections}
              <ArrowUpRight className="size-4 rtl:-scale-x-100" aria-hidden="true" />
            </Link>
          </div>
        </Reveal>

        <div className="mt-20 space-y-6 lg:space-y-8">
          {rows.map((row, r) => (
            <div key={r} className="grid gap-6 lg:grid-cols-12 lg:gap-8">
              {row.items.map(({ collection, index }, k) => (
                <Reveal key={collection.id} delay={k * 0.12} className={cn(row.spans[k])}>
                  <CollectionTile
                    collection={collection}
                    locale={locale}
                    index={index}
                    cover={coverFor(collection, pieces)}
                    exploreLabel={t.home.exploreCollection}
                    countLabel={plural(locale, collection.itemCount, t.collections.count)}
                    sizes={row.spans[k] === "lg:col-span-12" ? "100vw" : row.spans[k] === "lg:col-span-7" ? "(min-width: 1024px) 58vw, 100vw" : "(min-width: 1024px) 40vw, 100vw"}
                    heightClass={row.height}
                  />
                </Reveal>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Featured pieces — varied masonry                                    */
/* ------------------------------------------------------------------ */

export function FeaturedPieces({ locale, t, pieces }: { locale: Locale; t: Dictionary; pieces: PieceDTO[] }) {
  if (pieces.length === 0) return null;
  return (
    <section aria-labelledby="pieces-title" className="relative bg-ink-2 py-28 sm:py-36">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold/30 to-transparent" />
      <div className="shell">
        <Reveal className="flex flex-col gap-8 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <Eyebrow index="03">{t.home.piecesEyebrow}</Eyebrow>
            <h2 id="pieces-title" className="display mt-8 text-5xl text-ivory sm:text-6xl xl:text-7xl">
              {t.home.piecesTitle}
            </h2>
            <p className="mt-6 max-w-md leading-relaxed text-mist [:lang(ar)_&]:text-lg">{t.home.piecesText}</p>
          </div>
          <Link href={`/${locale}/gallery`} className="btn btn-outline self-start sm:self-auto">
            {t.home.viewGallery}
          </Link>
        </Reveal>

        <div className="mt-20 columns-1 gap-8 sm:columns-2 lg:columns-3 [&>*]:mb-14 [&>*]:break-inside-avoid">
          {pieces.map((piece, i) => (
            <Reveal key={piece.id} delay={(i % 3) * 0.1}>
              <PieceCard piece={piece} locale={locale} referenceLabel={t.piece.reference} index={i} />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Store introduction                                                  */
/* ------------------------------------------------------------------ */

export function StoreIntro({
  locale,
  t,
  title,
  text,
  image,
}: {
  locale: Locale;
  t: Dictionary;
  title: string;
  text: string;
  image: StoredImage | null;
}) {
  return (
    <section aria-labelledby="store-title" className="vitrine relative overflow-hidden py-28 sm:py-36 lg:py-44">
      <GemMark className="pointer-events-none absolute top-24 size-[34rem] text-gold/[0.03] start-[-8rem]" strokeWidth={0.35} />
      <div className="shell relative grid items-center gap-16 lg:grid-cols-12">
        <Reveal className="order-2 lg:order-1 lg:col-span-5">
          <Eyebrow index="05">{t.home.storeEyebrow}</Eyebrow>
          <h2 id="store-title" className="display mt-8 text-5xl text-ivory sm:text-6xl">
            <Emphasis text={title} />
          </h2>
          <p className="mt-6 text-sm tracking-[0.2em] text-gold/80 uppercase [:lang(ar)_&]:text-base [:lang(ar)_&]:tracking-normal">
            {t.brand.location}
          </p>
          <Prose text={text} className="mt-8 max-w-lg" />
          <div className="mt-10 flex flex-wrap gap-4">
            <Link href={`/${locale}/about`} className="btn btn-outline">
              {t.home.aboutLink}
            </Link>
            <Link href={`/${locale}/contact`} className="link-line self-center px-2 text-[0.72rem] tracking-[0.26em] text-gold-light uppercase [:lang(ar)_&]:text-base [:lang(ar)_&]:tracking-normal">
              {t.nav.contact}
              <ArrowUpRight className="size-4 rtl:-scale-x-100" aria-hidden="true" />
            </Link>
          </div>
        </Reveal>
        <div className="order-1 lg:order-2 lg:col-span-6 lg:col-start-7">
          <ImageReveal>
            <figure>
              <div className="frame aspect-[5/4] lg:aspect-[4/5]">
                {image && (
                  <Image
                    src={image.url}
                    alt={imageAlt(locale, image, title)}
                    fill
                    sizes="(min-width: 1024px) 45vw, 92vw"
                    quality={80}
                    className="object-cover"
                  />
                )}
              </div>
              {/* Captioning a sample photograph with the store's name would present it as the store itself */}
              {image && !isSampleImage(image) && (
                <figcaption className="mt-4 flex items-center justify-between text-xs text-mist">
                  <span>{t.brand.name}</span>
                  <span>{t.brand.location}</span>
                </figcaption>
              )}
            </figure>
          </ImageReveal>
        </div>
      </div>
    </section>
  );
}
