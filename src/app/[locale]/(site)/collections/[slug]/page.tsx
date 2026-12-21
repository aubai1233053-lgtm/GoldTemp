import type { Metadata, ParamMatching } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CollectionRail } from "@/components/catalog/collection-rail";
import { CollectionTile } from "@/components/catalog/collection-tile";
import { EmptyNiche } from "@/components/catalog/empty-niche";
import { PieceCard } from "@/components/catalog/piece-card";
import { wallAttrs, wallGridAttrs, wallLead, wallSlots } from "@/components/catalog/wall";
import { PageHeader } from "@/components/site/page-header";
import { PageHydrated } from "@/components/site/page-hydrated";
import { Eyebrow } from "@/components/ui/typography";
import { getDictionary, plural } from "@/i18n";
import { isLocale, pick } from "@/i18n/config";
import { coverFor } from "@/lib/catalog-helpers";
import { getCollectionBySlug, getCollections, getPieces } from "@/lib/data/catalog";
import { breadcrumbJsonLd, jsonLd, pageMetadata } from "@/lib/seo";
import type { ImageDTO, PieceDTO, StoredImage } from "@/lib/types";

const PLACEHOLDER = "__none__";

/**
 * A slug that was not prerendered waits for its complete render instead of streaming the generic shell:
 * an unknown collection then answers a real 404 (notFound() runs before the first byte, not after a 200
 * was sent), and a collection added after the build still renders on its first visit and is stored.
 */
export const unstable_paramMatching = { slug: "blocking" } satisfies ParamMatching<"slug">;

/** Card sizes for the lead of the page (catalog.css, "The lead"): about 5 of 12 columns on desktop. */
const FEATURE_SIZES = "(min-width: 1536px) 560px, (min-width: 64rem) 38vw, (min-width: 40rem) 52vw, 88vw";
const PAIR_SIZES = "(min-width: 1536px) 560px, (min-width: 64rem) 38vw, (min-width: 40rem) 45vw, 84vw";

type Photo = { url: string; width: number; height: number };

/**
 * Is the cover this photograph? The same file always is (a collection without a cover borrows its first
 * piece's photo). A cover that was not uploaded (no storage key: the sample covers, copies of a piece's
 * photo under another name) also is when it has the very same pixel size. Uploaded covers are matched by
 * file only: uploads share a few standard sizes, so equal sizes say nothing about them.
 */
function isCoverPhoto(cover: StoredImage, img: Photo) {
  if (cover.url === img.url) return true;
  return !cover.key && cover.width > 0 && cover.width === img.width && cover.height === img.height;
}

function toStored(img: ImageDTO): StoredImage {
  return { url: img.url, key: null, width: img.width, height: img.height, altAr: img.altAr, altEn: img.altEn };
}

/**
 * The header's photograph: never the same picture as a card on the page. The collection's cover, unless a
 * card shows it — then another view of one of its pieces that no card shows (preferring pieces further
 * down), or else, when that card opens the page (`front`: the lead or the first row), no photograph at all:
 * the header keeps its gold niche and the first piece below carries the picture. Only a card far down the
 * page with no other photo available lets the cover stay.
 */
function headerImage(cover: StoredImage | null, pieces: PieceDTO[], front: number): StoredImage | null {
  if (!cover) return null;
  const shown = pieces.findIndex((p) => p.images[0] && isCoverPhoto(cover, p.images[0]));
  if (shown < 0) return cover;
  const spares = (list: PieceDTO[]) => list.flatMap((p) => p.images.slice(1)).filter((img) => !isCoverPhoto(cover, img));
  const spare = spares(pieces.slice(front))[0] ?? spares(pieces.slice(0, front))[0];
  if (spare) return toStored(spare);
  return shown < front ? null : cover;
}


export async function generateStaticParams() {
  const collections = await getCollections();
  return collections.length > 0 ? collections.map((c) => ({ slug: c.slug })) : [{ slug: PLACEHOLDER }];
}

export async function generateMetadata({ params }: PageProps<"/[locale]/collections/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) return {};
  const collection = await getCollectionBySlug(slug);
  // Not `return {}`: crawlers that get metadata before the body (Bingbot, link previews) need the 404 here.
  if (!collection) notFound();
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
  // Full rows of three; one or two pieces over lead the wall as a feature or a pair (wall.ts).
  const lead = wallLead(pieces.length);
  const leading = pieces.slice(0, lead);
  const rest = pieces.slice(lead);
  const slots = wallSlots(rest.length);
  const image = headerImage(coverFor(collection, allPieces), pieces, lead || 3);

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
        image={image}
        imageAlt={image ? pick(locale, image.altAr, image.altEn) || name : ""}
        // Without a photograph of its own the header keeps an empty gold niche, not other collections' photos.
        niche={image ? undefined : []}
      >
        <p
          className="animate-fade-up mt-8 inline-flex items-center gap-3 text-sm text-gold-light light:text-gold-dark [:lang(ar)_&]:text-base"
          style={{ animationDelay: "0.6s" }}
        >
          <span aria-hidden="true" className="inline-block size-[0.4rem] rotate-45 bg-current" />
          {plural(locale, pieces.length, t.collections.count)}
        </p>
      </PageHeader>

      <section aria-labelledby="collection-pieces" className="shell pt-16 pb-28 sm:pt-24 lg:pb-36">
        <h2 id="collection-pieces" className="sr-only">
          {t.collections.piecesInCollection}
        </h2>
        {pieces.length > 0 ? (
          <>
            {lead === 1 && (
              <PieceCard
                layout="feature"
                piece={leading[0]}
                locale={locale}
                referenceLabel={t.piece.reference}
                viewLabel={t.ui.view}
                ctaLabel={t.common.viewDetails}
                sizes={FEATURE_SIZES}
                index={0}
                eager
              />
            )}
            {lead === 2 && (
              <div className="catalog-wall">
                <div className="catalog-pair">
                  {leading.map((piece, i) => (
                    <PieceCard
                      key={piece.id}
                      piece={piece}
                      locale={locale}
                      referenceLabel={t.piece.reference}
                      viewLabel={t.ui.view}
                      sizes={PAIR_SIZES}
                      index={i}
                      eager
                    />
                  ))}
                </div>
              </div>
            )}
            {rest.length > 0 && (
              <div className={lead > 0 ? "catalog-wall catalog-wall--after-lead" : "catalog-wall"}>
                <div className="catalog-grid" {...wallGridAttrs(slots)}>
                  {rest.map((piece, i) => (
                    <div key={piece.id} {...wallAttrs(slots[i])}>
                      <PieceCard
                        piece={piece}
                        locale={locale}
                        referenceLabel={t.piece.reference}
                        viewLabel={t.ui.view}
                        index={i}
                        eager={lead === 0 && i < 2}
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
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
      <PageHydrated />
    </>
  );
}
