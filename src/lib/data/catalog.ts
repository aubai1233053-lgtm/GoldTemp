import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { db } from "@/lib/db";
import { DEFAULT_SETTINGS } from "@/lib/defaults";
import {
  parseAboutValues,
  parseOpeningHours,
  parseSocialLinks,
  parseStoredImage,
} from "@/lib/parse";
import type { CollectionDTO, PieceDTO, SiteSettingsDTO } from "@/lib/types";
import type { SiteSettings } from "@/generated/prisma/client";

/** Cache tags invalidated by admin mutations. */
export const CATALOG_TAG = "catalog";
export const SETTINGS_TAG = "settings";

export function toSettingsDTO(row: SiteSettings): SiteSettingsDTO {
  return {
    announcementAr: row.announcementAr,
    announcementEn: row.announcementEn,
    showAnnouncement: row.showAnnouncement,
    heroTitleAr: row.heroTitleAr,
    heroTitleEn: row.heroTitleEn,
    heroDescriptionAr: row.heroDescriptionAr,
    heroDescriptionEn: row.heroDescriptionEn,
    heroImage: parseStoredImage(row.heroImage),
    introTitleAr: row.introTitleAr,
    introTitleEn: row.introTitleEn,
    introTextAr: row.introTextAr,
    introTextEn: row.introTextEn,
    introImage: parseStoredImage(row.introImage),
    editorialTitleAr: row.editorialTitleAr,
    editorialTitleEn: row.editorialTitleEn,
    editorialTextAr: row.editorialTextAr,
    editorialTextEn: row.editorialTextEn,
    editorialImage: parseStoredImage(row.editorialImage),
    storeTitleAr: row.storeTitleAr,
    storeTitleEn: row.storeTitleEn,
    storeTextAr: row.storeTextAr,
    storeTextEn: row.storeTextEn,
    storeImage: parseStoredImage(row.storeImage),
    aboutTitleAr: row.aboutTitleAr,
    aboutTitleEn: row.aboutTitleEn,
    aboutTextAr: row.aboutTextAr,
    aboutTextEn: row.aboutTextEn,
    aboutValues: parseAboutValues(row.aboutValues),
    aboutClosingAr: row.aboutClosingAr,
    aboutClosingEn: row.aboutClosingEn,
    aboutImage: parseStoredImage(row.aboutImage),
    aboutImage2: parseStoredImage(row.aboutImage2),
    phone: row.phone,
    whatsapp: row.whatsapp,
    email: row.email,
    addressAr: row.addressAr,
    addressEn: row.addressEn,
    googleMapsUrl: row.googleMapsUrl,
    mapEmbedUrl: row.mapEmbedUrl,
    openingHours: parseOpeningHours(row.openingHours),
    socialLinks: parseSocialLinks(row.socialLinks),
    showSampleNotice: row.showSampleNotice,
  };
}

/** Site content and business settings (cached; invalidated by the admin). */
export async function getSettings(): Promise<SiteSettingsDTO> {
  "use cache";
  cacheTag(SETTINGS_TAG);
  cacheLife("hours");
  const row = await db.siteSettings.findUnique({ where: { id: "site" } });
  return row ? toSettingsDTO(row) : DEFAULT_SETTINGS;
}

type Catalog = {
  collections: CollectionDTO[];
  pieces: PieceDTO[];
};

/**
 * The entire published catalogue in display order. A jewelry portfolio holds at most
 * a few hundred pieces, so one cached read serves every public page.
 */
export async function getCatalog(): Promise<Catalog> {
  "use cache";
  cacheTag(CATALOG_TAG);
  cacheLife("hours");

  const [collectionRows, itemRows] = await Promise.all([
    db.collection.findMany({
      where: { isPublished: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    }),
    db.jewelryItem.findMany({
      where: {
        isPublished: true,
        images: { some: {} },
        OR: [{ collectionId: null }, { collection: { isPublished: true } }],
      },
      include: {
        images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }, { createdAt: "asc" }] },
        collection: { select: { id: true, slug: true, nameAr: true, nameEn: true, sortOrder: true } },
      },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    }),
  ]);

  const collectionOrder = new Map(collectionRows.map((c, i) => [c.id, i]));
  const sortedItems = [...itemRows].sort((a, b) => {
    const ca = a.collectionId ? (collectionOrder.get(a.collectionId) ?? 999) : 1000;
    const cb = b.collectionId ? (collectionOrder.get(b.collectionId) ?? 999) : 1000;
    return ca - cb; // stable sort keeps the piece order within a collection
  });

  const pieces: PieceDTO[] = sortedItems.map((item) => ({
    id: item.id,
    slug: item.slug,
    titleAr: item.titleAr,
    titleEn: item.titleEn,
    descriptionAr: item.descriptionAr,
    descriptionEn: item.descriptionEn,
    collection: item.collection
      ? { id: item.collection.id, slug: item.collection.slug, nameAr: item.collection.nameAr, nameEn: item.collection.nameEn }
      : null,
    referenceNumber: item.referenceNumber,
    goldKarat: item.goldKarat,
    weightGrams: item.weightGrams ? item.weightGrams.toString() : null,
    isFeatured: item.isFeatured,
    images: item.images.map((img) => ({
      id: img.id,
      url: img.url,
      width: img.width,
      height: img.height,
      altAr: img.altAr,
      altEn: img.altEn,
      captionAr: img.captionAr,
      captionEn: img.captionEn,
      isPrimary: img.isPrimary,
      sortOrder: img.sortOrder,
    })),
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
  }));

  const counts = new Map<string, number>();
  for (const p of pieces) {
    if (p.collection) counts.set(p.collection.id, (counts.get(p.collection.id) ?? 0) + 1);
  }

  const collections: CollectionDTO[] = collectionRows.map((c) => ({
    id: c.id,
    slug: c.slug,
    nameAr: c.nameAr,
    nameEn: c.nameEn,
    descriptionAr: c.descriptionAr,
    descriptionEn: c.descriptionEn,
    cover: parseStoredImage(c.coverImage),
    sortOrder: c.sortOrder,
    isFeatured: c.isFeatured,
    itemCount: counts.get(c.id) ?? 0,
  }));

  return { collections, pieces };
}

export async function getCollections(): Promise<CollectionDTO[]> {
  return (await getCatalog()).collections;
}

export async function getFeaturedCollections(): Promise<CollectionDTO[]> {
  const collections = await getCollections();
  const featured = collections.filter((c) => c.isFeatured);
  return featured.length > 0 ? featured : collections;
}

export async function getCollectionBySlug(slug: string): Promise<CollectionDTO | null> {
  return (await getCollections()).find((c) => c.slug === slug) ?? null;
}

export async function getPieces(): Promise<PieceDTO[]> {
  return (await getCatalog()).pieces;
}

export async function getPiecesInCollection(collectionId: string): Promise<PieceDTO[]> {
  return (await getPieces()).filter((p) => p.collection?.id === collectionId);
}

export async function getFeaturedPieces(limit = 10): Promise<PieceDTO[]> {
  const pieces = await getPieces();
  const featured = pieces.filter((p) => p.isFeatured);
  return (featured.length > 0 ? featured : pieces).slice(0, limit);
}

export async function getPieceBySlug(slug: string): Promise<{
  piece: PieceDTO;
  previous: PieceDTO | null;
  next: PieceDTO | null;
  related: PieceDTO[];
} | null> {
  const pieces = await getPieces();
  const index = pieces.findIndex((p) => p.slug === slug);
  if (index === -1) return null;
  const piece = pieces[index];
  const sameCollection = pieces.filter((p) => p.id !== piece.id && p.collection?.id && p.collection.id === piece.collection?.id);
  const others = pieces.filter((p) => p.id !== piece.id && p.collection?.id !== piece.collection?.id);
  return {
    piece,
    previous: pieces.length > 1 ? pieces[(index - 1 + pieces.length) % pieces.length] : null,
    next: pieces.length > 1 ? pieces[(index + 1) % pieces.length] : null,
    related: [...sameCollection, ...others].slice(0, 4),
  };
}
