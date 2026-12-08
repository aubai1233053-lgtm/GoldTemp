import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowUpRight } from "lucide-react";
import { CollectionTile } from "@/components/catalog/collection-tile";
import { PieceCard } from "@/components/catalog/piece-card";
import { GemMark } from "@/components/brand/logo";
import { PageHeader } from "@/components/site/page-header";
import { Reveal } from "@/components/ui/reveal";
import { Eyebrow } from "@/components/ui/typography";
import { getDictionary, plural } from "@/i18n";
import { isLocale, pick } from "@/i18n/config";
import { coverFor } from "@/lib/catalog-helpers";
import { getCollectionBySlug, getCollections, getPieces } from "@/lib/data/catalog";
import { breadcrumbJsonLd, jsonLd, pageMetadata } from "@/lib/seo";

const PLACEHOLDER = "__none__";

export async function generateStaticParams() {
  const collections = await getCollections();
  return collections.length > 0 ? collections.map((c) => ({ slug: c.slug })) : [{ slug: PLACEHOLDER }];
}

export async function generateMetadata({ params }: PageProps<"/[locale]/collections/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const collection = await getCollectionBySlug(slug);
  if (!collection) return {};
  const pieces = await getPieces();
  const t = getDictionary(locale);
  const name = pick(locale, collection.nameAr, collection.nameEn);
  return pageMetadata({
    locale,
    path: `/collections/${collection.slug}`,
    title: `${name} — ${t.collections.title}`,
    description: pick(locale, collection.descriptionAr, collection.descriptionEn) || t.meta.collectionsDescription,
    image: coverFor(collection, pieces),
  });
}

/** Mirrors the collection layout while the slug-specific content streams in during client navigation. */
function CollectionSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="skeleton h-[62vh] min-h-[26rem] w-full" />
      <div className="shell grid gap-8 pt-16 pb-28 sm:grid-cols-2 sm:pt-24 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="flex flex-col gap-4">
            <div className="skeleton aspect-[4/5]" />
            <div className="skeleton h-3 w-24" />
            <div className="skeleton h-6 w-2/3" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function CollectionPage({ params }: PageProps<"/[locale]/collections/[slug]">) {
  // The slug is read inside the boundary, so one prefetched shell serves every collection link.
  return (
    <Suspense fallback={<CollectionSkeleton />}>
      <CollectionContent params={params} />
    </Suspense>
  );
}

async function CollectionContent({ params }: Pick<PageProps<"/[locale]/collections/[slug]">, "params">) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const collection = await getCollectionBySlug(slug);
  if (!collection) notFound();
  const t = getDictionary(locale);
  const [allPieces, collections] = await Promise.all([getPieces(), getCollections()]);
  const pieces = allPieces.filter((p) => p.collection?.id === collection.id);
  const others = collections.filter((c) => c.id !== collection.id);
  const name = pick(locale, collection.nameAr, collection.nameEn);
  const cover = coverFor(collection, allPieces);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLd(
            breadcrumbJsonLd([
              { name: t.piece.breadcrumbHome, path: `/${locale}` },
              { name: t.collections.title, path: `/${locale}/collections` },
              { name, path: `/${locale}/collections/${collection.slug}` },
            ]),
          ),
        }}
      />
      <PageHeader
        eyebrow={t.collections.title}
        title={name}
        intro={pick(locale, collection.descriptionAr, collection.descriptionEn)}
        image={cover}
        imageAlt={cover ? pick(locale, cover.altAr, cover.altEn) || name : ""}
      >
        <p className="animate-fade-up mt-8 text-xs tracking-[0.24em] text-gold-light uppercase [:lang(ar)_&]:text-sm [:lang(ar)_&]:tracking-normal" style={{ animationDelay: "0.6s" }}>
          {plural(locale, pieces.length, t.collections.count)}
        </p>
      </PageHeader>

      <section aria-label={t.collections.piecesInCollection} className="shell pt-16 pb-28 sm:pt-24">
        {pieces.length > 0 ? (
          <div className="columns-1 gap-8 sm:columns-2 lg:columns-3 [&>*]:mb-16 [&>*]:break-inside-avoid">
            {pieces.map((piece, i) => (
              <Reveal key={piece.id} delay={(i % 3) * 0.1}>
                <PieceCard piece={piece} locale={locale} referenceLabel={t.piece.reference} index={i} />
              </Reveal>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center py-24 text-center">
            <GemMark className="size-12 text-gold/60" strokeWidth={0.8} />
            <p className="mt-8 max-w-md text-mist">{t.collections.collectionEmpty}</p>
            <Link href={`/${locale}/collections`} className="btn btn-outline mt-10">
              {t.collections.all}
            </Link>
          </div>
        )}
      </section>

      {others.length > 0 && (
        <section aria-labelledby="other-collections" className="border-t border-line/60 bg-ink-2 py-24">
          <div className="shell">
            <div className="flex items-end justify-between gap-6">
              <div>
                <Eyebrow>{t.collections.title}</Eyebrow>
                <h2 id="other-collections" className="display mt-6 text-4xl text-ivory sm:text-5xl">
                  {t.collections.otherCollections}
                </h2>
              </div>
              <Link
                href={`/${locale}/collections`}
                className="link-line hidden text-[0.72rem] tracking-[0.26em] text-gold-light uppercase sm:inline-flex [:lang(ar)_&]:text-base [:lang(ar)_&]:tracking-normal"
              >
                {t.collections.all}
                <ArrowUpRight className="size-4 rtl:-scale-x-100" aria-hidden="true" />
              </Link>
            </div>
            <div className="no-scrollbar -mx-5 mt-12 flex snap-x snap-mandatory gap-5 overflow-x-auto px-5 pb-4 sm:-mx-8 sm:px-8 lg:-mx-14 lg:px-14">
              {others.map((c) => (
                <div key={c.id} className="w-[78vw] shrink-0 snap-start sm:w-[22rem]">
                  <CollectionTile
                    collection={c}
                    locale={locale}
                    index={collections.findIndex((x) => x.id === c.id)}
                    cover={coverFor(c, allPieces)}
                    exploreLabel={t.home.exploreCollection}
                    countLabel={plural(locale, c.itemCount, t.collections.count)}
                    sizes="(min-width: 640px) 22rem, 78vw"
                    heightClass="h-[26rem]"
                  />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
