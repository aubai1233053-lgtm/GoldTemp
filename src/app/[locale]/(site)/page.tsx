import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Editorial } from "@/components/home/editorial";
import { Hero } from "@/components/home/hero";
import { BrandIntro } from "@/components/home/brand-intro";
import { CollectionsMarquee } from "@/components/home/collections-marquee";
import { CollectionsShowcase } from "@/components/home/collections-showcase";
import { FeaturedScroll } from "@/components/home/featured-scroll";
import { StoreIntro } from "@/components/home/store-intro";
import { PageHydrated } from "@/components/site/page-hydrated";
import { VisitStore } from "@/components/site/visit-store";
import { getDictionary } from "@/i18n";
import { isLocale, pick } from "@/i18n/config";
import { whatsappHref } from "@/lib/business";
import { getCollections, getFeaturedCollections, getFeaturedPieces, getPieces, getSettings } from "@/lib/data/catalog";
import { jewelryStoreJsonLd, jsonLd, pageMetadata } from "@/lib/seo";
import { coverFor } from "@/lib/catalog-helpers";
import sampleManifest from "@/data/sample-images.json";
import type { CollectionDTO, PieceDTO, SiteSettingsDTO, StoredImage } from "@/lib/types";
import { stripEmphasis } from "@/lib/utils";
// The homepage's section styles, only on this route (the shared ones stay in globals.css).
import "@/styles/hero.css";
import "@/styles/home.css";
import "@/styles/featured.css";
import "@/styles/colonnade.css";

const sampleSources = new Map(
  ((sampleManifest as { images?: { file: string; sourceUrl?: string }[] }).images ?? []).map((e) => [e.file, e.sourceUrl || e.file]),
);
/** A photograph's identity: bundled samples cut from the same source photo count as one. */
const photoId = (url: string) => sampleSources.get(url) ?? url;

/**
 * The brand intro's small detail arch shows the About page's second photograph, as it always has. The
 * bundled sample for that slot (key null) is the hero's necklace again, two screens later; while it is
 * still the sample, the arch shows instead a closer view of a piece seen nowhere else on this page (not
 * in the hero, intro, editorial or store photographs, the colonnade or the featured strip). A
 * photograph the owner uploads is always used as chosen.
 */
function introDetailImage(
  settings: SiteSettingsDTO,
  collections: CollectionDTO[],
  pieces: PieceDTO[],
  featured: PieceDTO[],
): StoredImage | null {
  const chosen = settings.aboutImage2;
  if (chosen && chosen.key !== null) return chosen;
  const shown = new Set(
    [
      settings.heroImage,
      settings.introImage,
      settings.editorialImage,
      settings.storeImage,
      chosen,
      ...collections.map((c) => coverFor(c, pieces)),
      ...featured.flatMap((p) => p.images),
    ].flatMap((img) => (img ? [photoId(img.url)] : [])),
  );
  const candidates = pieces.filter((p) => p.images.length > 0 && !p.images.some((img) => shown.has(photoId(img.url))));
  const ordered = (p: PieceDTO) => [...p.images].sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary) || a.sortOrder - b.sortOrder);
  // Prefer a piece's second photograph (usually a closer view); else the first candidate's main one.
  const piece = candidates.find((p) => p.images.length > 1) ?? candidates[0];
  if (!piece) return chosen;
  const img = ordered(piece)[piece.images.length > 1 ? 1 : 0];
  return {
    url: img.url,
    key: null,
    width: img.width,
    height: img.height,
    // A piece's later photographs are described relative to its first ("the same bracelet"): name the piece.
    altAr: img.altAr ? `${piece.titleAr}: ${img.altAr}` : piece.titleAr,
    altEn: img.altEn ? `${piece.titleEn}: ${img.altEn}` : piece.titleEn,
  };
}

export async function generateMetadata({ params }: PageProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getDictionary(locale);
  const settings = await getSettings();
  return pageMetadata({
    locale,
    path: "/",
    title: t.meta.homeTitle,
    description: t.meta.homeDescription,
    image: settings.heroImage,
    absoluteTitle: true,
  });
}

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const [settings, collections, allCollections, featured, pieces] = await Promise.all([
    getSettings(),
    getFeaturedCollections(),
    getCollections(),
    getFeaturedPieces(10),
    getPieces(),
  ]);

  const heroTitle = pick(locale, settings.heroTitleAr, settings.heroTitleEn);
  const heroImageAlt = settings.heroImage
    ? pick(locale, settings.heroImage.altAr, settings.heroImage.altEn) || stripEmphasis(heroTitle)
    : "";
  const editorialTitle = pick(locale, settings.editorialTitleAr, settings.editorialTitleEn);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(jewelryStoreJsonLd(settings, locale, settings.heroImage)) }} />
      <Hero
        title={heroTitle}
        description={pick(locale, settings.heroDescriptionAr, settings.heroDescriptionEn)}
        image={settings.heroImage}
        imageAlt={heroImageAlt}
        exploreHref={`/${locale}/collections`}
        whatsappHref={whatsappHref(settings.whatsapp, t.contact.defaultWhatsappMessage)}
      />
      <CollectionsMarquee locale={locale} t={t} collections={allCollections} />
      <BrandIntro
        locale={locale}
        t={t}
        title={pick(locale, settings.introTitleAr, settings.introTitleEn)}
        text={pick(locale, settings.introTextAr, settings.introTextEn)}
        image={settings.introImage}
        detailImage={introDetailImage(settings, collections, pieces, featured)}
      />
      <CollectionsShowcase locale={locale} t={t} collections={collections} pieces={pieces} />
      <FeaturedScroll locale={locale} t={t} pieces={featured} />
      <Editorial
        chapter={4}
        eyebrow={t.home.editorialEyebrow}
        title={editorialTitle}
        text={pick(locale, settings.editorialTextAr, settings.editorialTextEn)}
        image={settings.editorialImage}
        imageAlt={
          settings.editorialImage
            ? pick(locale, settings.editorialImage.altAr, settings.editorialImage.altEn) || stripEmphasis(editorialTitle)
            : ""
        }
      />
      <StoreIntro
        locale={locale}
        t={t}
        title={pick(locale, settings.storeTitleAr, settings.storeTitleEn)}
        text={pick(locale, settings.storeTextAr, settings.storeTextEn)}
        image={settings.storeImage}
      />
      <VisitStore locale={locale} t={t} settings={settings} index={6} />
      <PageHydrated />
    </>
  );
}
