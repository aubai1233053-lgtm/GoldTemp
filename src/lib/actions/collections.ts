"use server";

import { adminBase } from "@/lib/auth/admin-path";
import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { Prisma } from "@/generated/prisma/client";
import { format } from "@/i18n/format";
import { CATALOG_TAG } from "@/lib/data/catalog";
import { db } from "@/lib/db";
import { parseStoredImage } from "@/lib/parse";
import { deleteStoredFile } from "@/lib/storage";
import { slugify } from "@/lib/utils";
import { bool, fail, guard, imageField, ok, SLUG_PATTERN, str, type ActionState } from "./shared";

export async function saveCollectionAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { locale, a } = await guard(formData);
  const id = str(formData, "id", 64) || null;
  const errors: Record<string, string> = {};

  const nameAr = str(formData, "nameAr", 120);
  const nameEn = str(formData, "nameEn", 120);
  const slugInput = str(formData, "slug", 100).toLowerCase();
  if (!nameAr) errors.nameAr = a.common.required;
  if (!nameEn) errors.nameEn = a.common.required;
  if (slugInput && !SLUG_PATTERN.test(slugInput)) errors.slug = a.pieces.slugHelp;

  const slug = slugInput || slugify(nameEn);
  const clash = await db.collection.findUnique({ where: { slug }, select: { id: true } });
  if (clash && clash.id !== id) errors.slug = a.collections.slugTaken;
  if (Object.keys(errors).length > 0) return fail(a.common.invalid, errors);

  const coverImage = imageField(formData, "coverImage");
  const sortOrderInput = Number(str(formData, "sortOrder", 6));
  const data = {
    slug,
    nameAr,
    nameEn,
    descriptionAr: str(formData, "descriptionAr", 1500),
    descriptionEn: str(formData, "descriptionEn", 1500),
    coverImage: coverImage ?? Prisma.DbNull,
    isPublished: bool(formData, "isPublished"),
    isFeatured: bool(formData, "isFeatured"),
    sortOrder: Number.isFinite(sortOrderInput) ? Math.trunc(sortOrderInput) : 0,
  };

  let createdId: string | null = null;
  try {
    if (id) {
      const previous = await db.collection.findUnique({ where: { id }, select: { coverImage: true } });
      if (!previous) return fail(a.common.notFound);
      await db.collection.update({ where: { id }, data });
      const old = parseStoredImage(previous.coverImage);
      if (old?.key && old.key !== coverImage?.key) await deleteStoredFile(old.key);
    } else {
      const max = await db.collection.aggregate({ _max: { sortOrder: true } });
      const created = await db.collection.create({
        data: { ...data, sortOrder: str(formData, "sortOrder", 6) ? data.sortOrder : (max._max.sortOrder ?? -1) + 1 },
      });
      createdId = created.id;
    }
  } catch (error) {
    console.error("[saveCollection]", error);
    return fail(a.common.error);
  }

  updateTag(CATALOG_TAG);
  if (createdId) redirect(`${adminBase(locale)}/collections/${createdId}?created=1`);
  return ok(a.common.saved);
}

export async function deleteCollectionAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { locale, a } = await guard(formData);
  const id = str(formData, "id", 64);
  const collection = await db.collection.findUnique({
    where: { id },
    select: { coverImage: true, _count: { select: { items: true } } },
  });
  if (!collection) return fail(a.common.notFound);
  if (collection._count.items > 0) return fail(format(a.collections.hasItems, { n: collection._count.items }));

  await db.collection.delete({ where: { id } });
  await deleteStoredFile(parseStoredImage(collection.coverImage)?.key);
  updateTag(CATALOG_TAG);
  redirect(`${adminBase(locale)}/collections?deleted=1`);
}

export async function moveCollectionAction(formData: FormData): Promise<void> {
  await guard(formData);
  const id = str(formData, "id", 64);
  const direction = str(formData, "direction", 4) === "up" ? -1 : 1;
  const all = await db.collection.findMany({ orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }], select: { id: true } });
  const index = all.findIndex((c) => c.id === id);
  const target = index + direction;
  if (index === -1 || target < 0 || target >= all.length) return;
  [all[index], all[target]] = [all[target], all[index]];
  await db.$transaction(all.map((c, i) => db.collection.update({ where: { id: c.id }, data: { sortOrder: i } })));
  updateTag(CATALOG_TAG);
}
