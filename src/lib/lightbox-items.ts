import type { LightboxItem } from "@/components/gallery/lightbox";
import { pick, type Locale } from "@/i18n/config";
import type { PieceDTO } from "./types";

/** Flattens pieces into localized lightbox items (one per photograph). */
export function piecesToLightboxItems(
  pieces: PieceDTO[],
  locale: Locale,
  { withLinks = true }: { withLinks?: boolean } = {},
): LightboxItem[] {
  return pieces.flatMap((piece) => {
    const title = pick(locale, piece.titleAr, piece.titleEn);
    const subtitle = piece.collection ? pick(locale, piece.collection.nameAr, piece.collection.nameEn) : undefined;
    return piece.images.map((img) => ({
      id: img.id,
      src: img.url,
      width: img.width,
      height: img.height,
      alt: pick(locale, img.altAr, img.altEn) || title,
      caption: pick(locale, img.captionAr, img.captionEn) || undefined,
      title,
      subtitle,
      href: withLinks ? `/${locale}/jewelry/${piece.slug}` : undefined,
    }));
  });
}
