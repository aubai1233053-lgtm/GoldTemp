import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { requireAdmin } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { DEFAULT_SETTINGS } from "@/lib/defaults";
import { normalizeSearch } from "@/i18n/format";
import { parseStoredImage } from "@/lib/parse";
import type { ImageDTO, SiteSettingsDTO, StoredImage } from "@/lib/types";
import { toSettingsDTO } from "./catalog";

/*
 * Uncached reads for the admin dashboard. Each reader verifies the admin session itself,
 * and the dashboard must always show the latest state (including drafts).
 */

export async function getAdminSettings(): Promise<SiteSettingsDTO> {
  await requireAdmin();
  const row = await db.siteSettings.findUnique({ where: { id: "site" } });
  return row ? toSettingsDTO(row) : DEFAULT_SETTINGS;
}

export type AdminCollection = {
  id: string;
  slug: string;
  nameAr: string;
  nameEn: string;
  descriptionAr: string;
  descriptionEn: string;
  cover: StoredImage | null;
  sortOrder: number;
  isFeatured: boolean;
  isPublished: boolean;
  itemCount: number;
  updatedAt: Date;
};

function toAdminCollection(
  row: Prisma.CollectionGetPayload<{ include: { _count: { select: { items: true } } } }>,
): AdminCollection {
  return {
    id: row.id,
    slug: row.slug,
    nameAr: row.nameAr,
    nameEn: row.nameEn,
    descriptionAr: row.descriptionAr,
    descriptionEn: row.descriptionEn,
    cover: parseStoredImage(row.coverImage),
    sortOrder: row.sortOrder,
    isFeatured: row.isFeatured,
    isPublished: row.isPublished,
    itemCount: row._count.items,
    updatedAt: row.updatedAt,
  };
}

export async function getAdminCollections(): Promise<AdminCollection[]> {
  await requireAdmin();
  const rows = await db.collection.findMany({
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    include: { _count: { select: { items: true } } },
  });
  return rows.map(toAdminCollection);
}

export async function getAdminCollection(id: string): Promise<AdminCollection | null> {
  await requireAdmin();
  const row = await db.collection.findUnique({ where: { id }, include: { _count: { select: { items: true } } } });
  return row ? toAdminCollection(row) : null;
}

export type AdminPieceRow = {
  id: string;
  slug: string;
  titleAr: string;
  titleEn: string;
  referenceNumber: string | null;
  isPublished: boolean;
  isFeatured: boolean;
  sortOrder: number;
  collection: { id: string; nameAr: string; nameEn: string; isPublished: boolean } | null;
  thumbnail: { url: string; width: number; height: number } | null;
  imageCount: number;
  updatedAt: Date;
};

const pieceRowInclude = {
  collection: { select: { id: true, nameAr: true, nameEn: true, isPublished: true } },
  images: { orderBy: [{ isPrimary: "desc" }, { sortOrder: "asc" }], take: 1, select: { url: true, width: true, height: true } },
  _count: { select: { images: true } },
} satisfies Prisma.JewelryItemInclude;

function toPieceRow(row: Prisma.JewelryItemGetPayload<{ include: typeof pieceRowInclude }>): AdminPieceRow {
  return {
    id: row.id,
    slug: row.slug,
    titleAr: row.titleAr,
    titleEn: row.titleEn,
    referenceNumber: row.referenceNumber,
    isPublished: row.isPublished,
    isFeatured: row.isFeatured,
    sortOrder: row.sortOrder,
    collection: row.collection,
    thumbnail: row.images[0] ?? null,
    imageCount: row._count.images,
    updatedAt: row.updatedAt,
  };
}

export type PieceFilters = { q?: string; collection?: string; status?: string };

export async function getAdminPieces(filters: PieceFilters = {}): Promise<AdminPieceRow[]> {
  await requireAdmin();
  const where: Prisma.JewelryItemWhereInput = {};
  if (filters.collection === "none") where.collectionId = null;
  else if (filters.collection) where.collectionId = filters.collection;
  if (filters.status === "published") where.isPublished = true;
  if (filters.status === "draft") where.isPublished = false;
  if (filters.status === "featured") where.isFeatured = true;
  if (filters.status === "nophotos") where.images = { none: {} };

  const rows = await db.jewelryItem.findMany({
    where,
    orderBy: [{ collection: { sortOrder: "asc" } }, { sortOrder: "asc" }, { createdAt: "desc" }],
    include: pieceRowInclude,
  });
  let list = rows.map(toPieceRow);

  // Search in memory with the same Arabic-aware normalisation as the public site.
  const q = normalizeSearch(filters.q ?? "");
  if (q) {
    list = list.filter((p) =>
      normalizeSearch([p.titleAr, p.titleEn, p.referenceNumber ?? "", p.slug].join(" ")).includes(q),
    );
  }
  return list;
}

export async function getRecentPieces(limit = 6): Promise<AdminPieceRow[]> {
  await requireAdmin();
  const rows = await db.jewelryItem.findMany({ orderBy: { createdAt: "desc" }, take: limit, include: pieceRowInclude });
  return rows.map(toPieceRow);
}

export type AdminPiece = {
  id: string;
  slug: string;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  collectionId: string | null;
  referenceNumber: string | null;
  goldKarat: number | null;
  weightGrams: string | null;
  isPublished: boolean;
  isFeatured: boolean;
  sortOrder: number;
  images: ImageDTO[];
  collectionPublished: boolean;
};

export async function getAdminPiece(id: string): Promise<AdminPiece | null> {
  await requireAdmin();
  const row = await db.jewelryItem.findUnique({
    where: { id },
    include: {
      images: { orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }] },
      collection: { select: { isPublished: true } },
    },
  });
  if (!row) return null;
  return {
    id: row.id,
    slug: row.slug,
    titleAr: row.titleAr,
    titleEn: row.titleEn,
    descriptionAr: row.descriptionAr,
    descriptionEn: row.descriptionEn,
    collectionId: row.collectionId,
    referenceNumber: row.referenceNumber,
    goldKarat: row.goldKarat,
    weightGrams: row.weightGrams ? row.weightGrams.toString() : null,
    isPublished: row.isPublished,
    isFeatured: row.isFeatured,
    sortOrder: row.sortOrder,
    collectionPublished: row.collection ? row.collection.isPublished : true,
    images: row.images.map((img) => ({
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
  };
}

export async function getOverviewStats() {
  await requireAdmin();
  const [pieces, published, collections, withoutPhotos, samplePieceImages, settings, covers] = await Promise.all([
    db.jewelryItem.count(),
    db.jewelryItem.count({ where: { isPublished: true } }),
    db.collection.count(),
    db.jewelryItem.count({ where: { images: { none: {} } } }),
    db.jewelryImage.count({ where: { url: { startsWith: "/samples/" } } }),
    getAdminSettings(),
    db.collection.findMany({ select: { coverImage: true } }),
  ]);
  const settingsImages = [
    settings.heroImage,
    settings.introImage,
    settings.editorialImage,
    settings.storeImage,
    settings.aboutImage,
    settings.aboutImage2,
    ...covers.map((c) => parseStoredImage(c.coverImage)),
  ];
  const sampleImages = samplePieceImages + settingsImages.filter((img) => img?.url.startsWith("/samples/")).length;
  return { pieces, published, drafts: pieces - published, collections, withoutPhotos, sampleImages };
}
