import { z } from "zod";
import { DEFAULT_ABOUT_VALUES, DEFAULT_OPENING_HOURS } from "./defaults";
import type { AboutValue, OpeningHour, SocialLinks, StoredImage } from "./types";

const storedImageSchema = z.object({
  url: z.string().min(1),
  key: z.string().nullable().optional(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  altAr: z.string().optional(),
  altEn: z.string().optional(),
});

export const openingHourSchema = z.object({
  day: z.number().int().min(0).max(6),
  open: z.string().regex(/^\d{2}:\d{2}$/),
  close: z.string().regex(/^\d{2}:\d{2}$/),
  closed: z.boolean(),
});

const aboutValueSchema = z.object({
  titleAr: z.string(),
  titleEn: z.string(),
  textAr: z.string(),
  textEn: z.string(),
});

const socialSchema = z
  .object({
    instagram: z.string(),
    facebook: z.string(),
    tiktok: z.string(),
    snapchat: z.string(),
    youtube: z.string(),
    x: z.string(),
  })
  .partial();

/** Safely read a StoredImage from a JSON column. */
export function parseStoredImage(value: unknown): StoredImage | null {
  const parsed = storedImageSchema.safeParse(value);
  if (!parsed.success) return null;
  return { ...parsed.data, key: parsed.data.key ?? null };
}

export function parseOpeningHours(value: unknown): OpeningHour[] {
  const parsed = z.array(openingHourSchema).safeParse(value);
  return parsed.success && parsed.data.length > 0 ? parsed.data : DEFAULT_OPENING_HOURS;
}

export function parseAboutValues(value: unknown): AboutValue[] {
  const parsed = z.array(aboutValueSchema).safeParse(value);
  return parsed.success ? parsed.data : DEFAULT_ABOUT_VALUES;
}

export function parseSocialLinks(value: unknown): SocialLinks {
  const parsed = socialSchema.safeParse(value ?? {});
  if (!parsed.success) return {};
  return Object.fromEntries(Object.entries(parsed.data).filter(([, v]) => typeof v === "string" && v.trim())) as SocialLinks;
}
