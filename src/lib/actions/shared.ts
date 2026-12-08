import "server-only";
import { getAdminDictionary, type AdminDictionary } from "@/i18n/admin";
import { isLocale, type Locale } from "@/i18n/config";
import { requireAdmin, type AdminUser } from "@/lib/auth/session";
import { parseStoredImage } from "@/lib/parse";
import type { StoredImage } from "@/lib/types";
import type { ActionState } from "@/lib/action-state";

export type { ActionState } from "@/lib/action-state";

export function str(formData: FormData, name: string, max = 5000): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export function bool(formData: FormData, name: string): boolean {
  const value = formData.get(name);
  return value === "on" || value === "true" || value === "1";
}

export function localeOf(formData: FormData): Locale {
  const value = formData.get("locale");
  return isLocale(value) ? value : "ar";
}

/** Every admin action starts here: the session is verified on the server, never trusted from the client. */
export async function guard(formData: FormData): Promise<{ locale: Locale; a: AdminDictionary; admin: AdminUser }> {
  const locale = localeOf(formData);
  const admin = await requireAdmin(locale);
  return { locale, a: getAdminDictionary(locale), admin };
}

const ALLOWED_IMAGE_URL = /^(\/samples\/[\w\-/.]+|\/media\/uploads\/[\w\-/.]+|https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\/[\w\-/.%]+)$/i;

/** Reads a StoredImage JSON field and only accepts images from our own storage. */
export function imageField(formData: FormData, name: string): StoredImage | null {
  const raw = formData.get(name);
  if (typeof raw !== "string" || !raw) return null;
  try {
    const image = parseStoredImage(JSON.parse(raw));
    if (!image || !ALLOWED_IMAGE_URL.test(image.url) || image.url.includes("..")) return null;
    // The storage key decides which file gets deleted later, so it must belong to this very image.
    const expectedKey = image.url.startsWith("/samples/") ? null : image.url.startsWith("/media/") ? `local:${image.url.slice("/media/".length)}` : `blob:${image.url}`;
    if ((image.key ?? null) !== expectedKey) return null;
    return {
      ...image,
      altAr: str(formData, `${name}AltAr`, 300) || image.altAr || "",
      altEn: str(formData, `${name}AltEn`, 300) || image.altEn || "",
    };
  } catch {
    return null;
  }
}

export function ok(message: string): ActionState {
  return { ok: true, message, ts: Date.now() };
}

export function fail(message: string, errors?: Record<string, string>): ActionState {
  return { ok: false, message, errors, ts: Date.now() };
}

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
