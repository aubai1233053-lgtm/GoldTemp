import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CatalogBrowser } from "@/components/catalog/catalog-browser";
import { PageHeader } from "@/components/site/page-header";
import { PageHydrated } from "@/components/site/page-hydrated";
import { getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";
import { getCollections, getPieces } from "@/lib/data/catalog";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[locale]/collections">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getDictionary(locale);
  return pageMetadata({
    locale,
    path: "/collections",
    title: t.meta.collectionsTitle,
    description: t.meta.collectionsDescription,
  });
}

export default async function CollectionsPage({ params }: PageProps<"/[locale]/collections">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const [collections, pieces] = await Promise.all([getCollections(), getPieces()]);

  // Keep the primary photo and one alternate for pointer previews.
  const lightPieces = pieces.map((p) => ({ ...p, images: p.images.slice(0, 2) }));

  return (
    <>
      <PageHeader className="catalog-heading" eyebrow={t.collections.eyebrow} title={t.collections.title} intro={t.collections.intro} />
      <section className="shell pb-32">
        <CatalogBrowser
          pieces={lightPieces}
          collections={collections.map((c) => ({ id: c.id, slug: c.slug, nameAr: c.nameAr, nameEn: c.nameEn }))}
        />
      </section>
      <PageHydrated />
    </>
  );
}
