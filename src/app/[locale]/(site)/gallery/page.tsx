import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GemMark } from "@/components/brand/logo";
import { GalleryWall } from "@/components/gallery/gallery-wall";
import { PageHeader } from "@/components/site/page-header";
import { getDictionary, plural } from "@/i18n";
import { isLocale } from "@/i18n/config";
import { getPieces } from "@/lib/data/catalog";
import { piecesToLightboxItems } from "@/lib/lightbox-items";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[locale]/gallery">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getDictionary(locale);
  return pageMetadata({ locale, path: "/gallery", title: t.meta.galleryTitle, description: t.meta.galleryDescription });
}

export default async function GalleryPage({ params }: PageProps<"/[locale]/gallery">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const items = piecesToLightboxItems(await getPieces(), locale);

  return (
    <>
      <PageHeader eyebrow={t.gallery.eyebrow} title={t.gallery.title} intro={t.gallery.intro}>
        {items.length > 0 && (
          <p className="animate-fade-up mt-8 text-xs tracking-[0.24em] text-gold-light uppercase [:lang(ar)_&]:text-sm [:lang(ar)_&]:tracking-normal" style={{ animationDelay: "0.6s" }}>
            {plural(locale, items.length, t.gallery.photographs)}
          </p>
        )}
      </PageHeader>
      <section className="px-3 pb-32 sm:px-5 lg:px-8">
        {items.length > 0 ? (
          <GalleryWall items={items} />
        ) : (
          <div className="flex flex-col items-center py-24 text-center">
            <GemMark className="size-12 text-gold/60" strokeWidth={0.8} />
            <p className="mt-8 text-mist">{t.gallery.empty}</p>
          </div>
        )}
      </section>
    </>
  );
}
