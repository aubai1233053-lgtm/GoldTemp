import type { CollectionDTO, PieceDTO, StoredImage } from "./types";

/** The collection's cover, or the primary photograph of its first piece. */
export function coverFor(collection: CollectionDTO, pieces: PieceDTO[]): StoredImage | null {
  if (collection.cover) return collection.cover;
  const first = pieces.find((p) => p.collection?.id === collection.id && p.images.length > 0);
  const img = first?.images[0];
  return img
    ? { url: img.url, key: null, width: img.width, height: img.height, altAr: img.altAr, altEn: img.altEn }
    : null;
}
