import { BUSINESS } from "./defaults";

/** Digits only, e.g. "+964 790 384 0444" -> "9647903840444". */
export function digitsOnly(value: string): string {
  return value.replace(/\D/g, "");
}

/** The WhatsApp number as people read it: the formatted phone number when both are the same line. */
export function whatsappDisplay(whatsapp: string, phone: string): string {
  return digitsOnly(phone) === whatsapp ? phone : `+${whatsapp}`;
}

export function telHref(phone: string): string {
  const digits = digitsOnly(phone);
  return digits ? `tel:+${digits}` : "#";
}

/** WhatsApp click-to-chat link with an optional pre-filled, correctly encoded message. */
export function whatsappHref(number: string, message?: string): string {
  const digits = digitsOnly(number) || BUSINESS.whatsapp;
  const base = `https://wa.me/${digits}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

/** Google Maps directions to the store. Uses the business listing name + address, never invented coordinates. */
export function directionsHref(): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(BUSINESS.mapsQuery)}`;
}

const MAP_EMBED_HOSTS = new Set(["www.google.com", "google.com", "maps.google.com"]);

/** Only genuine Google Maps embed URLs may be framed on the site. */
export function isGoogleMapsEmbedUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.port && MAP_EMBED_HOSTS.has(url.hostname) && url.pathname.startsWith("/maps/embed");
  } catch {
    return false;
  }
}

/** Embeddable map (no API key). An explicit embed URL configured in the admin takes precedence. */
export function mapEmbedSrc(configured: string, locale: "ar" | "en"): string {
  if (configured && isGoogleMapsEmbedUrl(configured)) {
    return configured;
  }
  return `https://maps.google.com/maps?q=${encodeURIComponent(BUSINESS.mapsQuery)}&hl=${locale}&z=16&output=embed`;
}

/** Turns stored social handles/URLs into absolute links. */
export function socialHref(network: string, value: string): string {
  if (/^https?:\/\//i.test(value)) return value;
  const handle = value.replace(/^@/, "");
  switch (network) {
    case "instagram":
      return `https://www.instagram.com/${handle}`;
    case "facebook":
      return `https://www.facebook.com/${handle}`;
    case "tiktok":
      return `https://www.tiktok.com/@${handle}`;
    case "snapchat":
      return `https://www.snapchat.com/add/${handle}`;
    case "youtube":
      return `https://www.youtube.com/@${handle}`;
    case "x":
      return `https://x.com/${handle}`;
    default:
      return value;
  }
}
