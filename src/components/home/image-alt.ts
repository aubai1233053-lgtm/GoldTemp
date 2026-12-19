import { pick, type Locale } from "@/i18n/config";
import type { StoredImage } from "@/lib/types";

/** Alt text of a stored photograph in the visitor's language, or a fallback. */
export function imageAlt(locale: Locale, image: StoredImage | null, fallback: string) {
  return image ? pick(locale, image.altAr, image.altEn) || fallback : fallback;
}
