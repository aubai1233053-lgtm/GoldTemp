import Image from "next/image";
import Link from "next/link";
import { CollectionTile } from "@/components/catalog/collection-tile";
import { FeaturedScroll } from "@/components/home/featured-scroll";
import { GemMark } from "@/components/brand/logo";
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
/* 1 — Meet the house                                                  */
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
    <section id="intro" aria-labelledby="intro-title" className="vitrine relative scroll-mt-24 overflow-hidden py-20 sm:py-28 lg:py-32">
      <div className="shell grid items-center gap-10 lg:grid-cols-12 lg:gap-12 lg:gap-y-0">
        <div className="relative lg:col-span-6">
          {image ? (
            <div className="frame relative aspect-[4/5]">
              <Image
                src={image.url}
                alt={imageAlt(locale, image, title)}
                fill
                sizes="(min-width: 1024px) 42vw, 90vw"
                quality={80}
                className="object-cover"
              />
            </div>
          ) : (
            <div className="frame aspect-[4/5] bg-ink-2" />
          )}
          {detailImage && (
            <div className="absolute -bottom-8 w-[38%] end-[-3%] sm:-bottom-10 sm:end-[-5%]">
              <div className="frame relative aspect-square ring-8 ring-ink">
                <Image
                  src={detailImage.url}
                  alt={imageAlt(locale, detailImage, title)}
                  fill
                  sizes="(min-width: 1024px) 18vw, 40vw"
                  quality={80}
                  className="object-cover"
                />
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 lg:col-start-8">
          <Eyebrow index={1}>{t.home.introEyebrow}</Eyebrow>
          <h2 id="intro-title" className="display mt-5 text-4xl text-ivory sm:text-5xl xl:text-6xl">
            <Emphasis text={title} />
          </h2>
          <Prose text={text} className="mt-5 max-w-lg" />
          <Link href={`/${locale}/about`} className="btn btn-outline mt-8">
            {t.hero.story}
          </Link>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 2 — Walk the collections                                            */
/* ------------------------------------------------------------------ */

type Row = { items: { collection: CollectionDTO; index: number }[]; spans: string[]; height: string };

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
    let height = "h-[24rem] sm:h-[30rem] lg:h-[34rem]";
    if (size === 1) {
      spans = ["lg:col-span-12"];
      height = "h-[24rem] sm:h-[28rem] lg:h-[30rem]";
    } else if (size === 2) {
      spans = p % 2 === 0 ? ["lg:col-span-7", "lg:col-span-5"] : ["lg:col-span-5", "lg:col-span-7"];
    } else {
      spans = ["lg:col-span-4", "lg:col-span-4", "lg:col-span-4"];
      height = "h-[24rem] sm:h-[28rem] lg:h-[28rem]";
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
    <section aria-labelledby="collections-title" className="relative overflow-hidden border-t border-line/50 bg-ink py-24 sm:py-32">
      <div className="shell relative">
        <div className="mx-auto max-w-2xl text-center">
          <Eyebrow index={2} className="justify-center">
            {t.home.collectionsEyebrow}
          </Eyebrow>
          <h2 id="collections-title" className="display mt-5 text-4xl text-ivory sm:text-5xl xl:text-6xl">
            {t.home.collectionsTitle}
          </h2>
          <p className="mx-auto mt-5 max-w-lg text-base leading-[1.75] text-mist [:lang(ar)_&]:text-lg [:lang(ar)_&]:leading-[1.9]">
            {t.home.collectionsText}
          </p>
        </div>

        <div className="mt-14 space-y-5 lg:mt-16 lg:space-y-7">
          {rows.map((row, r) => (
            <div key={r} className="grid gap-5 lg:grid-cols-12 lg:gap-7">
              {row.items.map(({ collection, index }, k) => (
                <div key={collection.id} className={cn(row.spans[k])}>
                  <CollectionTile
                    collection={collection}
                    locale={locale}
                    index={index}
                    cover={coverFor(collection, pieces)}
                    exploreLabel={t.home.exploreCollection}
                    countLabel={plural(locale, collection.itemCount, t.collections.count)}
                    sizes={
                      row.spans[k] === "lg:col-span-12"
                        ? "100vw"
                        : row.spans[k] === "lg:col-span-7"
                          ? "(min-width: 1024px) 58vw, 100vw"
                          : "(min-width: 1024px) 40vw, 100vw"
                    }
                    heightClass={row.height}
                  />
                </div>
              ))}
            </div>
          ))}
        </div>

        <div className="mt-12 flex justify-center">
          <Link href={`/${locale}/collections`} className="btn btn-gold">
            {t.home.viewAllCollections}
          </Link>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* 3 — Look closer                                                     */
/* ------------------------------------------------------------------ */

export function FeaturedPieces({ locale, t, pieces }: { locale: Locale; t: Dictionary; pieces: PieceDTO[] }) {
  return <FeaturedScroll locale={locale} t={t} pieces={pieces} />;
}

/* ------------------------------------------------------------------ */
/* 5 — Arrive at the store                                             */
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
    <section aria-labelledby="store-title" className="vitrine relative overflow-hidden py-24 sm:py-32 lg:py-36">
      <GemMark className="pointer-events-none absolute top-24 size-[30rem] text-gold/[0.03] end-[-6rem]" strokeWidth={0.35} />
      <div className="shell relative grid items-center gap-12 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-6 lg:col-start-7">
          <figure>
            {image ? (
              <div className="frame relative aspect-[5/4] lg:aspect-[4/5]">
                <Image
                  src={image.url}
                  alt={imageAlt(locale, image, title)}
                  fill
                  sizes="(min-width: 1024px) 45vw, 92vw"
                  quality={80}
                  className="object-cover"
                />
              </div>
            ) : (
              <div className="frame aspect-[5/4] bg-ink-2 lg:aspect-[4/5]" />
            )}
            {image && !isSampleImage(image) && (
              <figcaption className="mt-4 flex items-center justify-between text-xs text-mist">
                <span>{t.brand.name}</span>
                <span>{t.brand.location}</span>
              </figcaption>
            )}
          </figure>
        </div>
        <div className="lg:col-span-5 lg:col-start-1 lg:row-start-1">
          <Eyebrow index={5}>{t.home.storeEyebrow}</Eyebrow>
          <h2 id="store-title" className="display mt-5 text-4xl text-ivory sm:text-5xl">
            <Emphasis text={title} />
          </h2>
          <p className="mt-3 text-sm text-gold/85 [:lang(ar)_&]:text-base">{t.brand.location}</p>
          <Prose text={text} className="mt-5 max-w-lg" />
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={`/${locale}/about`} className="btn btn-outline">
              {t.home.aboutLink}
            </Link>
            <Link href={`/${locale}/contact`} className="btn btn-gold">
              {t.nav.contact}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
