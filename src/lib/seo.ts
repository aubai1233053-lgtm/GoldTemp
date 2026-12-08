import type { Metadata } from "next";
import { defaultLocale, ogLocale, type Locale } from "@/i18n/config";
import { BUSINESS } from "./defaults";
import { digitsOnly, socialHref } from "./business";
import { sortedHours } from "./hours";
import { SOCIAL_NETWORKS, type SiteSettingsDTO, type StoredImage } from "./types";
import { siteUrl } from "./utils";

/** Canonical + hreflang alternates for a path that exists in both languages. */
export function alternates(locale: Locale, path: string): Metadata["alternates"] {
  const suffix = path === "/" ? "" : path;
  return {
    canonical: `/${locale}${suffix}`,
    languages: {
      ar: `/ar${suffix}`,
      en: `/en${suffix}`,
      "x-default": `/${defaultLocale}${suffix}`,
    },
  };
}

export function pageMetadata({
  locale,
  path,
  title,
  description,
  image,
  absoluteTitle = false,
}: {
  locale: Locale;
  path: string;
  title: string;
  description: string;
  image?: StoredImage | null;
  absoluteTitle?: boolean;
}): Metadata {
  const images = image ? [{ url: image.url, width: image.width, height: image.height }] : undefined;
  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    alternates: alternates(locale, path),
    openGraph: {
      title,
      description,
      url: `/${locale}${path === "/" ? "" : path}`,
      locale: ogLocale[locale],
      images,
    },
    twitter: { card: "summary_large_image", title, description, images: images?.map((i) => i.url) },
  };
}

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/** schema.org JewelryStore. Only facts supplied by the store are included (no ratings, no coordinates). */
export function jewelryStoreJsonLd(settings: SiteSettingsDTO, locale: Locale, image?: StoredImage | null) {
  const base = siteUrl();
  const sameAs = SOCIAL_NETWORKS.filter((n) => settings.socialLinks[n]).map((n) => socialHref(n, settings.socialLinks[n] ?? ""));
  return {
    "@context": "https://schema.org",
    "@type": "JewelryStore",
    "@id": `${base}/#store`,
    name: locale === "ar" ? BUSINESS.nameAr : BUSINESS.nameEn,
    alternateName: locale === "ar" ? BUSINESS.nameEn : BUSINESS.nameAr,
    url: `${base}/${locale}`,
    telephone: `+${digitsOnly(settings.phone)}`,
    ...(settings.email ? { email: settings.email } : {}),
    ...(image ? { image: image.url.startsWith("http") ? image.url : `${base}${image.url}` } : {}),
    address: {
      "@type": "PostalAddress",
      streetAddress: locale === "ar" ? "بناية رواد، شارع المنصور" : "Building Rowad, Al Mansur Street",
      addressLocality: locale === "ar" ? "بغداد" : "Baghdad",
      addressRegion: locale === "ar" ? "المنصور" : "Al-Mansour",
      addressCountry: "IQ",
    },
    hasMap: settings.googleMapsUrl,
    openingHoursSpecification: sortedHours(settings.openingHours)
      .filter((h) => !h.closed)
      .map((h) => ({
        "@type": "OpeningHoursSpecification",
        dayOfWeek: `https://schema.org/${DAY_NAMES[h.day]}`,
        opens: h.open,
        closes: h.close,
      })),
    ...(sameAs.length > 0 ? { sameAs } : {}),
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  const base = siteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: `${base}${item.path}`,
    })),
  };
}

/** Serialises JSON-LD safely for a <script> tag. */
export function jsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
