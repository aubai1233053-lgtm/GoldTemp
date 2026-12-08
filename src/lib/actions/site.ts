"use server";

import { isGoogleMapsEmbedUrl } from "@/lib/business";
import { updateTag } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { CATALOG_TAG, SETTINGS_TAG } from "@/lib/data/catalog";
import { db } from "@/lib/db";
import { DEFAULT_SETTINGS } from "@/lib/defaults";
import { parseStoredImage } from "@/lib/parse";
import { deleteStoredFile } from "@/lib/storage";
import { SOCIAL_NETWORKS, type AboutValue, type OpeningHour, type StoredImage } from "@/lib/types";
import { bool, fail, guard, imageField, ok, str, type ActionState } from "./shared";

const IMAGE_COLUMNS = ["heroImage", "introImage", "editorialImage", "storeImage", "aboutImage", "aboutImage2"] as const;
type ImageColumn = (typeof IMAGE_COLUMNS)[number];

function jsonOrNull(image: StoredImage | null) {
  return image ?? Prisma.DbNull;
}

/** Saves the settings row and deletes any uploaded image that was replaced or removed. */
async function saveSettings(data: Prisma.SiteSettingsUpdateInput, imageColumns: Partial<Record<ImageColumn, StoredImage | null>>) {
  const previous = await db.siteSettings.findUnique({ where: { id: "site" } });
  const imageData = Object.fromEntries(Object.entries(imageColumns).map(([k, v]) => [k, jsonOrNull(v ?? null)]));
  const payload = { ...data, ...imageData };

  if (previous) {
    await db.siteSettings.update({ where: { id: "site" }, data: payload });
  } else {
    // First save: start from the defaults so untouched sections keep sensible content.
    // Image columns are left out (JSON nulls need Prisma.DbNull, and the payload sets the ones being edited).
    const defaults: Record<string, unknown> = { ...DEFAULT_SETTINGS };
    for (const column of IMAGE_COLUMNS) delete defaults[column];
    await db.siteSettings.create({
      data: { ...(defaults as Prisma.SiteSettingsCreateInput), ...(payload as Prisma.SiteSettingsCreateInput), id: "site" },
    });
  }

  if (previous) {
    for (const [column, next] of Object.entries(imageColumns) as [ImageColumn, StoredImage | null][]) {
      const old = parseStoredImage(previous[column]);
      if (old?.key && old.key !== next?.key) await deleteStoredFile(old.key);
    }
  }
  updateTag(SETTINGS_TAG);
}

export async function saveHomepageAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { a } = await guard(formData);
  const s = (name: string, max = 3000) => str(formData, name, max);
  const errors: Record<string, string> = {};
  if (!s("heroTitleAr")) errors.heroTitleAr = a.common.required;
  if (!s("heroTitleEn")) errors.heroTitleEn = a.common.required;
  if (Object.keys(errors).length > 0) return fail(a.common.invalid, errors);

  try {
    await saveSettings(
      {
        announcementAr: s("announcementAr", 200),
        announcementEn: s("announcementEn", 200),
        showAnnouncement: bool(formData, "showAnnouncement"),
        heroTitleAr: s("heroTitleAr", 200),
        heroTitleEn: s("heroTitleEn", 200),
        heroDescriptionAr: s("heroDescriptionAr", 600),
        heroDescriptionEn: s("heroDescriptionEn", 600),
        introTitleAr: s("introTitleAr", 200),
        introTitleEn: s("introTitleEn", 200),
        introTextAr: s("introTextAr"),
        introTextEn: s("introTextEn"),
        editorialTitleAr: s("editorialTitleAr", 200),
        editorialTitleEn: s("editorialTitleEn", 200),
        editorialTextAr: s("editorialTextAr"),
        editorialTextEn: s("editorialTextEn"),
        storeTitleAr: s("storeTitleAr", 200),
        storeTitleEn: s("storeTitleEn", 200),
        storeTextAr: s("storeTextAr"),
        storeTextEn: s("storeTextEn"),
      },
      {
        heroImage: imageField(formData, "heroImage"),
        introImage: imageField(formData, "introImage"),
        editorialImage: imageField(formData, "editorialImage"),
        storeImage: imageField(formData, "storeImage"),
      },
    );
  } catch (error) {
    console.error("[saveHomepage]", error);
    return fail(a.common.error);
  }
  return ok(a.common.saved);
}

export async function saveFeaturedAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { a } = await guard(formData);
  const collectionIds = formData.getAll("featuredCollection").map(String).slice(0, 100);
  const pieceIds = formData.getAll("featuredPiece").map(String).slice(0, 500);
  await db.$transaction([
    db.collection.updateMany({ where: { id: { notIn: collectionIds } }, data: { isFeatured: false } }),
    db.collection.updateMany({ where: { id: { in: collectionIds } }, data: { isFeatured: true } }),
    db.jewelryItem.updateMany({ where: { id: { notIn: pieceIds } }, data: { isFeatured: false } }),
    db.jewelryItem.updateMany({ where: { id: { in: pieceIds } }, data: { isFeatured: true } }),
  ]);
  updateTag(CATALOG_TAG);
  return ok(a.common.saved);
}

export async function saveAboutAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { a } = await guard(formData);
  const s = (name: string, max = 4000) => str(formData, name, max);
  const values: AboutValue[] = [];
  const titlesAr = formData.getAll("valueTitleAr").map(String);
  const titlesEn = formData.getAll("valueTitleEn").map(String);
  const textsAr = formData.getAll("valueTextAr").map(String);
  const textsEn = formData.getAll("valueTextEn").map(String);
  for (let i = 0; i < Math.min(titlesAr.length, 12); i++) {
    const v = {
      titleAr: titlesAr[i]?.trim().slice(0, 120) ?? "",
      titleEn: titlesEn[i]?.trim().slice(0, 120) ?? "",
      textAr: textsAr[i]?.trim().slice(0, 600) ?? "",
      textEn: textsEn[i]?.trim().slice(0, 600) ?? "",
    };
    if (v.titleAr || v.titleEn) values.push(v);
  }

  try {
    await saveSettings(
      {
        aboutTitleAr: s("aboutTitleAr", 200),
        aboutTitleEn: s("aboutTitleEn", 200),
        aboutTextAr: s("aboutTextAr"),
        aboutTextEn: s("aboutTextEn"),
        aboutClosingAr: s("aboutClosingAr", 600),
        aboutClosingEn: s("aboutClosingEn", 600),
        aboutValues: values,
      },
      {
        aboutImage: imageField(formData, "aboutImage"),
        aboutImage2: imageField(formData, "aboutImage2"),
      },
    );
  } catch (error) {
    console.error("[saveAbout]", error);
    return fail(a.common.error);
  }
  return ok(a.common.saved);
}

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;

export async function saveSettingsAction(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const { a } = await guard(formData);
  const s = (name: string, max = 500) => str(formData, name, max);
  const errors: Record<string, string> = {};

  const phone = s("phone", 40);
  const whatsapp = s("whatsapp", 20).replace(/\D/g, "");
  const email = s("email", 200);
  const googleMapsUrl = s("googleMapsUrl", 500);
  const mapEmbedUrl = s("mapEmbedUrl", 2000);

  if (!/^\+?[\d\s()-]{7,25}$/.test(phone)) errors.phone = a.settings.phoneInvalid;
  if (!/^\d{8,15}$/.test(whatsapp)) errors.whatsapp = a.settings.whatsappInvalid;
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = a.common.invalid;
  if (!/^https:\/\/\S+$/.test(googleMapsUrl)) errors.googleMapsUrl = a.settings.urlInvalid;
  if (mapEmbedUrl && !isGoogleMapsEmbedUrl(mapEmbedUrl)) errors.mapEmbedUrl = a.settings.urlInvalid;

  const openingHours: OpeningHour[] = [];
  for (let day = 0; day < 7; day++) {
    const closed = bool(formData, `closed-${day}`);
    const open = s(`open-${day}`, 5) || "10:00";
    const close = s(`close-${day}`, 5) || "22:00";
    if (!closed && (!TIME.test(open) || !TIME.test(close))) errors[`hours-${day}`] = a.settings.timeInvalid;
    openingHours.push({ day, open, close, closed });
  }

  const socialLinks: Record<string, string> = {};
  for (const network of SOCIAL_NETWORKS) {
    const value = s(`social-${network}`, 300);
    if (!value) continue;
    if (/^https?:\/\//i.test(value) ? !/^https:\/\/\S+$/i.test(value) : !/^@?[\w.\-]{1,60}$/.test(value)) {
      errors[`social-${network}`] = a.settings.urlInvalid;
    } else {
      socialLinks[network] = value;
    }
  }

  if (Object.keys(errors).length > 0) return fail(a.common.invalid, errors);

  try {
    await saveSettings(
      {
        phone,
        whatsapp,
        email,
        addressAr: s("addressAr", 300),
        addressEn: s("addressEn", 300),
        googleMapsUrl,
        mapEmbedUrl,
        openingHours,
        socialLinks,
        showSampleNotice: bool(formData, "showSampleNotice"),
      },
      {},
    );
  } catch (error) {
    console.error("[saveSettings]", error);
    return fail(a.common.error);
  }
  return ok(a.common.saved);
}
