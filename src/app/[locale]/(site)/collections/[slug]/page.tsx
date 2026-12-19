import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CollectionRail } from "@/components/catalog/collection-rail";
import { CollectionTile } from "@/components/catalog/collection-tile";
import { EmptyNiche } from "@/components/catalog/empty-niche";
import { PieceCard } from "@/components/catalog/piece-card";
import { wallAttrs, wallGridAttrs, wallSlots } from "@/components/catalog/wall";
import { PageHeader } from "@/components/site/page-header";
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
      <div className="shell pt-16 pb-28 sm:pt-24">
        <div className="catalog-wall">
          <div className="catalog-grid">
            {wallSlots(3).map((slot, i) => (
              <div key={i} {...wallAttrs(slot)} className="flex flex-col gap-4">
                <div className="skeleton arch-mask aspect-[3/4]" />
                <div className="skeleton mt-2 h-3 w-24" />
                <div className="skeleton h-6 w-2/3" />
              </div>
            ))}
          </div>
        </div>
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
  const slots = wallSlots(pieces.length);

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
        <p
          className="animate-fade-up mt-8 inline-flex items-center gap-3 text-sm text-gold-light light:text-gold-dark [:lang(ar)_&]:text-base"
          style={{ animationDelay: "0.6s" }}
        >
          <span aria-hidden="true" className="inline-block size-[0.4rem] rotate-45 bg-current" />
          {plural(locale, pieces.length, t.collections.count)}
        </p>
      </PageHeader>

      <section aria-label={t.collections.piecesInCollection} className="shell pt-16 pb-28 sm:pt-24 lg:pb-36">
        {pieces.length > 0 ? (
          <div className="catalog-wall">
            <div className="catalog-grid" {...wallGridAttrs(slots)}>
              {pieces.map((piece, i) => (
                <div key={piece.id} {...wallAttrs(slots[i])}>
                  <PieceCard
                    piece={piece}
                    locale={locale}
                    referenceLabel={t.piece.reference}
                    viewLabel={t.ui.view}
                    index={i}
                    eager={i < 2}
                  />
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center py-20 text-center">
            <EmptyNiche reveal="view" />
            <p className="mt-10 max-w-md text-mist [:lang(ar)_&]:text-[1.0625rem] [:lang(ar)_&]:leading-[1.9]">
              {t.collections.collectionEmpty}
            </p>
            <Link href={`/${locale}/collections`} className="btn btn-outline mt-10">
              {t.collections.all}
            </Link>
          </div>
        )}
      </section>

      {others.length > 0 && (
        <section aria-labelledby="other-collections" className="border-t border-line/60 bg-ink-2 py-24 sm:py-32">
          <div className="shell">
            <CollectionRail
              heading={
                <>
                  <Eyebrow>{t.collections.title}</Eyebrow>
                  <h2 id="other-collections" className="display mt-6 text-4xl text-ivory sm:text-5xl lg:text-6xl">
                    {t.collections.otherCollections}
                  </h2>
                </>
              }
              actions={
                <Link href={`/${locale}/collections`} className="btn btn-outline hidden min-h-11 sm:inline-flex">
                  {t.collections.all}
                </Link>
              }
            >
              {others.map((c, i) => (
                <div key={c.id} className="w-[74vw] max-w-[20rem] sm:w-[19rem] sm:max-w-none lg:w-[20rem]">
                  <CollectionTile
                    collection={c}
                    locale={locale}
                    index={i}
                    cover={coverFor(c, allPieces)}
                    exploreLabel={t.home.exploreCollection}
                    countLabel={plural(locale, c.itemCount, t.collections.count)}
                    sizes="(min-width: 640px) 20rem, 74vw"
                    heightClass="h-[26rem] sm:h-[27rem] lg:h-[28rem]"
                  />
                </div>
              ))}
            </CollectionRail>
            <Link href={`/${locale}/collections`} className="btn btn-outline mt-8 sm:hidden">
              {t.collections.all}
            </Link>
          </div>
        </section>
      )}
    </>
  );
}
