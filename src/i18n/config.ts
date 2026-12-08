export const locales = ["ar", "en"] as const;
export type Locale = (typeof locales)[number];

/** Arabic is the default language of the site. */
export const defaultLocale: Locale = "ar";

/** Cookie that remembers the visitor's language preference. */
export const LOCALE_COOKIE = "NEXT_LOCALE";

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (locales as readonly string[]).includes(value);
}

export function dirOf(locale: Locale): "rtl" | "ltr" {
  return locale === "ar" ? "rtl" : "ltr";
}

export function otherLocale(locale: Locale): Locale {
  return locale === "ar" ? "en" : "ar";
}

/** BCP-47 tags used for Intl formatting. Arabic uses Latin digits for legibility next to phone numbers. */
export const intlLocale: Record<Locale, string> = {
  ar: "ar-IQ-u-nu-latn",
  en: "en-GB",
};

export const ogLocale: Record<Locale, string> = {
  ar: "ar_IQ",
  en: "en_US",
};

/** Pick the field matching the locale from a bilingual record, falling back to the other language. */
export function pick(locale: Locale, ar: string | null | undefined, en: string | null | undefined): string {
  const primary = locale === "ar" ? ar : en;
  const fallback = locale === "ar" ? en : ar;
  return (primary && primary.trim()) || (fallback ?? "") || "";
}
