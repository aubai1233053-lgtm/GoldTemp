"use client";

import type { StoredImage } from "@/lib/types";

export const ACCEPTED_IMAGE_TYPES = "image/jpeg,image/png,image/webp,image/avif";

const MAX_EDGE = 2560;
/** Hosting platforms limit request bodies (Vercel: 4.5 MB), so large photos are reduced in the browser first. */
const DIRECT_UPLOAD_LIMIT = 3.5 * 1024 * 1024;

export type UploadError = "unsupported" | "tooLarge" | "failed";

function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

/** Downscales very large photos so uploads stay fast and within platform limits. */
async function prepare(file: File): Promise<Blob> {
  if (file.size <= DIRECT_UPLOAD_LIMIT) return file;
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  } catch {
    return file; // let the server decide (it validates by decoding)
  }
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) return file;
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  for (const quality of [0.92, 0.85, 0.75]) {
    let blob = await toBlob(canvas, "image/webp", quality);
    // Some browsers cannot encode WebP and silently return PNG instead.
    if (!blob || blob.type !== "image/webp") blob = await toBlob(canvas, "image/jpeg", quality);
    if (blob && blob.size <= DIRECT_UPLOAD_LIMIT) return blob;
  }
  return file;
}

type UploadResult<T> = { ok: true; data: T } | { ok: false; error: UploadError };

async function post<T>(file: File, fields: Record<string, string>): Promise<UploadResult<T>> {
  try {
    const body = new FormData();
    const blob = await prepare(file);
    body.append("file", blob, file.name);
    for (const [key, value] of Object.entries(fields)) body.append(key, value);
    const response = await fetch("/api/admin/upload", { method: "POST", body, credentials: "same-origin" });
    if (response.status === 413) return { ok: false, error: "tooLarge" };
    if (response.status === 415) return { ok: false, error: "unsupported" };
    if (!response.ok) return { ok: false, error: "failed" };
    const json = (await response.json()) as { image: T };
    return { ok: true, data: json.image };
  } catch {
    return { ok: false, error: "failed" };
  }
}

/** Uploads an image for a settings/collection field and returns its stored reference. */
export function uploadFieldImage(file: File, folder: "collections" | "site") {
  return post<StoredImage>(file, { folder });
}

/** Uploads an image and attaches it to a jewelry piece. */
export function uploadPieceImage(file: File, pieceId: string) {
  return post<{ id: string }>(file, { folder: "pieces", pieceId });
}
