import type { MetadataRoute } from "next";
import { locales } from "@/i18n/config";
import { getCatalog } from "@/lib/data/catalog";
import { siteUrl } from "@/lib/utils";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const { collections, pieces } = await getCatalog();

  const entry = (path: string, priority: number, lastModified?: string): MetadataRoute.Sitemap[number][] =>
    locales.map((locale) => ({
      url: `${base}/${locale}${path}`,
      lastModified,
      priority,
      alternates: {
        languages: Object.fromEntries(locales.map((l) => [l, `${base}/${l}${path}`])),
      },
    }));

  return [
    ...entry("", 1),
    ...entry("/collections", 0.9),
    ...entry("/gallery", 0.8),
    ...entry("/about", 0.6),
    ...entry("/contact", 0.8),
    ...collections.flatMap((c) => entry(`/collections/${c.slug}`, 0.8)),
    ...pieces.flatMap((p) => entry(`/jewelry/${p.slug}`, 0.7, p.updatedAt)),
  ];
}
