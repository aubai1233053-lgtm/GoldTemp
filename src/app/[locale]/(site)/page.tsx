import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Editorial } from "@/components/home/editorial";
import { Hero } from "@/components/home/hero";
import { BrandIntro } from "@/components/home/brand-intro";
import { CollectionsMarquee } from "@/components/home/collections-marquee";
import { CollectionsShowcase } from "@/components/home/collections-showcase";
import { FeaturedScroll } from "@/components/home/featured-scroll";
import { StoreIntro } from "@/components/home/store-intro";
import { VisitStore } from "@/components/site/visit-store";
import { getDictionary } from "@/i18n";
import { isLocale, pick } from "@/i18n/config";
import { whatsappHref } from "@/lib/business";
import { getCollections, getFeaturedCollections, getFeaturedPieces, getPieces, getSettings } from "@/lib/data/catalog";
import { jewelryStoreJsonLd, jsonLd, pageMetadata } from "@/lib/seo";
import { stripEmphasis } from "@/lib/utils";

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
        detailImage={settings.aboutImage2}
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
    </>
  );
}
