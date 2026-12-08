import "server-only";
import { randomBytes } from "node:crypto";
import sharp, { type Metadata } from "sharp";
import type { StoredImage } from "@/lib/types";
import { getStorage } from "./index";

export const MAX_UPLOAD_BYTES = 15 * 1024 * 1024;
const ALLOWED_FORMATS = new Set(["jpeg", "png", "webp", "avif", "heif", "tiff"]);
const MAX_EDGE = 2560;

export class ImageUploadError extends Error {
  constructor(public code: "unsupported" | "tooLarge" | "empty") {
    super(code);
  }
}

/**
 * Validates an uploaded image by decoding it (not by trusting its extension or MIME type),
 * strips metadata, fixes orientation, limits the size and stores it as WebP.
 */
export async function processAndStoreImage(input: Buffer, folder: string, nameHint = "image"): Promise<StoredImage> {
  if (input.length === 0) throw new ImageUploadError("empty");
  if (input.length > MAX_UPLOAD_BYTES) throw new ImageUploadError("tooLarge");

  let meta: Metadata;
  try {
    meta = await sharp(input, { limitInputPixels: 80_000_000 }).metadata();
  } catch {
    throw new ImageUploadError("unsupported");
  }
  if (!meta.format || !ALLOWED_FORMATS.has(meta.format)) throw new ImageUploadError("unsupported");

  const { data, info } = await sharp(input, { limitInputPixels: 80_000_000 })
    .rotate()
    .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: "inside", withoutEnlargement: true })
    .toColorspace("srgb")
    .webp({ quality: 86, effort: 5 })
    .toBuffer({ resolveWithObject: true });

  const safeName =
    nameHint
      .toLowerCase()
      .replace(/\.[a-z0-9]+$/, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "image";
  const now = new Date();
  const key = `uploads/${folder}/${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/${randomBytes(6).toString("hex")}-${safeName}.webp`;
  const stored = await getStorage().put(key, data, "image/webp");
  return { url: stored.url, key: stored.key, width: info.width, height: info.height };
}
