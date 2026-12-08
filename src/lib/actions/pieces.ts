"use server";

import { adminBase } from "@/lib/auth/admin-path";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@/generated/prisma/client";
import { CATALOG_TAG } from "@/lib/data/catalog";
import { db } from "@/lib/db";
import { deleteStoredFile } from "@/lib/storage";
import { slugify } from "@/lib/utils";
import { bool, fail, guard, ok, SLUG_PATTERN, str, type ActionState } from "./shared";

async function uniquePieceSlug(base: string, excludeId?: string): Promise<string> {
  let slug = base;
  for (let i = 2; i < 200; i++) {
    const existing = await db.jewelryItem.findUnique({ where: { slug }, select: { id: true } });
    if (!existing || existing.id === excludeId) return slug;
    slug = `${base}-${i}`;
  }
  return `${base}-${Date.now().toString(36)}`;
}

export async function savePieceAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { locale, a } = await guard(formData);
  const id = str(formData, "id", 64) || null;
  const errors: Record<string, string> = {};

  const titleAr = str(formData, "titleAr", 200);
  const titleEn = str(formData, "titleEn", 200);
  const descriptionAr = str(formData, "descriptionAr", 4000);
  const descriptionEn = str(formData, "descriptionEn", 4000);
  const slugInput = str(formData, "slug", 100).toLowerCase();
  const collectionId = str(formData, "collectionId", 64) || null;
  const referenceNumber = str(formData, "referenceNumber", 60) || null;
  const karatInput = str(formData, "goldKarat", 4);
  const weightInput = str(formData, "weightGrams", 12).replace(",", ".");
  const sortOrderInput = str(formData, "sortOrder", 6);

  if (!titleAr) errors.titleAr = a.common.required;
  if (!titleEn) errors.titleEn = a.common.required;
  if (slugInput && !SLUG_PATTERN.test(slugInput)) errors.slug = a.pieces.slugHelp;

  let goldKarat: number | null = null;
  if (karatInput) {
    const k = Number(karatInput);
    if (!Number.isInteger(k) || k < 8 || k > 24) errors.goldKarat = a.pieces.karatInvalid;
    else goldKarat = k;
  }
  let weightGrams: string | null = null;
  if (weightInput) {
    if (!/^\d{1,5}(\.\d{1,2})?$/.test(weightInput) || Number(weightInput) <= 0) errors.weightGrams = a.pieces.weightInvalid;
    else weightGrams = weightInput;
  }
  const sortOrder = Number.isFinite(Number(sortOrderInput)) ? Math.trunc(Number(sortOrderInput)) : 0;

  if (collectionId) {
    const exists = await db.collection.findUnique({ where: { id: collectionId }, select: { id: true } });
    if (!exists) errors.collectionId = a.common.notFound;
  }
  if (referenceNumber) {
    const clash = await db.jewelryItem.findUnique({ where: { referenceNumber }, select: { id: true } });
    if (clash && clash.id !== id) errors.referenceNumber = a.pieces.referenceTaken;
  }
  if (slugInput) {
    const clash = await db.jewelryItem.findUnique({ where: { slug: slugInput }, select: { id: true } });
    if (clash && clash.id !== id) errors.slug = a.pieces.slugTaken;
  }
  if (Object.keys(errors).length > 0) return fail(a.common.invalid, errors);

  const data = {
    titleAr,
    titleEn,
    descriptionAr,
    descriptionEn,
    collectionId,
    referenceNumber,
    goldKarat,
    weightGrams: weightGrams ? new Prisma.Decimal(weightGrams) : null,
    isPublished: bool(formData, "isPublished"),
    isFeatured: bool(formData, "isFeatured"),
    sortOrder,
  };

  let createdId: string | null = null;
  try {
    if (id) {
      const slug = slugInput || (await uniquePieceSlug(slugify(titleEn), id));
      await db.jewelryItem.update({ where: { id }, data: { ...data, slug } });
    } else {
      const slug = slugInput || (await uniquePieceSlug(slugify(titleEn)));
      const created = await db.jewelryItem.create({ data: { ...data, slug } });
      createdId = created.id;
    }
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025") return fail(a.common.notFound);
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") return fail(a.common.invalid, { slug: a.pieces.slugTaken });
    console.error("[savePiece]", error);
    return fail(a.common.error);
  }

  updateTag(CATALOG_TAG);
  if (createdId) redirect(`${adminBase(locale)}/pieces/${createdId}?created=1`);
  return ok(a.common.saved);
}

export async function deletePieceAction(formData: FormData): Promise<void> {
  const { locale } = await guard(formData);
  const id = str(formData, "id", 64);
  const piece = await db.jewelryItem.findUnique({ where: { id }, include: { images: { select: { storageKey: true } } } });
  if (piece) {
    await db.jewelryItem.delete({ where: { id } });
    await Promise.all(piece.images.map((img) => deleteStoredFile(img.storageKey)));
    updateTag(CATALOG_TAG);
  }
  redirect(`${adminBase(locale)}/pieces?deleted=1`);
}

/** Moves a piece up/down within its collection. */
export async function movePieceAction(formData: FormData): Promise<void> {
  await guard(formData);
  const id = str(formData, "id", 64);
  const direction = str(formData, "direction", 4) === "up" ? -1 : 1;
  const piece = await db.jewelryItem.findUnique({ where: { id }, select: { collectionId: true } });
  if (!piece) return;
  const siblings = await db.jewelryItem.findMany({
    where: { collectionId: piece.collectionId },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
    select: { id: true },
  });
  const index = siblings.findIndex((s) => s.id === id);
  const target = index + direction;
  if (index === -1 || target < 0 || target >= siblings.length) return;
  [siblings[index], siblings[target]] = [siblings[target], siblings[index]];
  await db.$transaction(siblings.map((s, i) => db.jewelryItem.update({ where: { id: s.id }, data: { sortOrder: i } })));
  updateTag(CATALOG_TAG);
}

/* ------------------------------ Images ------------------------------ */

export async function updateImageDetailsAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { a } = await guard(formData);
  const imageId = str(formData, "imageId", 64);
  try {
    await db.jewelryImage.update({
      where: { id: imageId },
      data: {
        altAr: str(formData, "altAr", 300),
        altEn: str(formData, "altEn", 300),
        captionAr: str(formData, "captionAr", 500),
        captionEn: str(formData, "captionEn", 500),
      },
    });
  } catch {
    return fail(a.common.notFound);
  }
  updateTag(CATALOG_TAG);
  return ok(a.common.saved);
}

export async function setPrimaryImageAction(formData: FormData): Promise<void> {
  await guard(formData);
  const imageId = str(formData, "imageId", 64);
  const image = await db.jewelryImage.findUnique({ where: { id: imageId }, select: { jewelryItemId: true } });
  if (!image) return;
  await db.$transaction([
    db.jewelryImage.updateMany({ where: { jewelryItemId: image.jewelryItemId }, data: { isPrimary: false } }),
    db.jewelryImage.update({ where: { id: imageId }, data: { isPrimary: true } }),
  ]);
  updateTag(CATALOG_TAG);
}

export async function moveImageAction(formData: FormData): Promise<void> {
  await guard(formData);
  const imageId = str(formData, "imageId", 64);
  const direction = str(formData, "direction", 4) === "up" ? -1 : 1;
  const image = await db.jewelryImage.findUnique({ where: { id: imageId }, select: { jewelryItemId: true } });
  if (!image) return;
  const siblings = await db.jewelryImage.findMany({
    where: { jewelryItemId: image.jewelryItemId },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    select: { id: true },
  });
  const index = siblings.findIndex((s) => s.id === imageId);
  const target = index + direction;
  if (index === -1 || target < 0 || target >= siblings.length) return;
  [siblings[index], siblings[target]] = [siblings[target], siblings[index]];
  await db.$transaction(siblings.map((s, i) => db.jewelryImage.update({ where: { id: s.id }, data: { sortOrder: i } })));
  updateTag(CATALOG_TAG);
}

export async function deleteImageAction(formData: FormData): Promise<void> {
  await guard(formData);
  const imageId = str(formData, "imageId", 64);
  const image = await db.jewelryImage.findUnique({ where: { id: imageId } });
  if (!image) return;
  await db.$transaction(async (tx) => {
    await tx.jewelryImage.delete({ where: { id: imageId } });
    if (image.isPrimary) {
      const next = await tx.jewelryImage.findFirst({
        where: { jewelryItemId: image.jewelryItemId },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      });
      if (next) await tx.jewelryImage.update({ where: { id: next.id }, data: { isPrimary: true } });
    }
  });
  await deleteStoredFile(image.storageKey);
  updateTag(CATALOG_TAG);
}
