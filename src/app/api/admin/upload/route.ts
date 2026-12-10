import { revalidateTag } from "next/cache";
import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/lib/auth/constants";
import { validateSessionToken } from "@/lib/auth/session";
import { CATALOG_TAG } from "@/lib/data/catalog";
import { db } from "@/lib/db";
import { ImageUploadError, MAX_UPLOAD_BYTES, processAndStoreImage } from "@/lib/storage/images";

const FOLDERS = new Set(["pieces", "collections", "site"]);
/** Multipart overhead allowance on top of the decoded image budget. */
const MAX_CONTENT_LENGTH = MAX_UPLOAD_BYTES + 256 * 1024;

function sameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  // Prefer Host; only fall back to X-Forwarded-Host when Host is absent.
  const host = request.headers.get("host") ?? request.headers.get("x-forwarded-host");
  if (!host) return false;
  try {
    return new URL(origin).host === host.split(",")[0]!.trim();
  } catch {
    return false;
  }
}

/**
 * Authenticated image upload.
 * - Without `pieceId`: stores the image and returns { url, key, width, height } for a form field.
 * - With `pieceId`: also attaches the image to that jewelry piece and returns the new image row.
 */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: "forbidden" }, { status: 403 });
  const admin = await validateSessionToken((await cookies()).get(SESSION_COOKIE)?.value);
  if (!admin) return Response.json({ error: "unauthorized" }, { status: 401 });

  const contentLength = request.headers.get("content-length");
  if (contentLength && Number(contentLength) > MAX_CONTENT_LENGTH) {
    return Response.json({ error: "tooLarge" }, { status: 413 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ error: "invalid" }, { status: 400 });
  }
  const file = form.get("file");
  const folder = String(form.get("folder") ?? "site");
  const pieceId = form.get("pieceId") ? String(form.get("pieceId")) : null;
  if (!(file instanceof File) || !FOLDERS.has(folder)) return Response.json({ error: "invalid" }, { status: 400 });
  if (file.size > MAX_UPLOAD_BYTES) return Response.json({ error: "tooLarge" }, { status: 413 });

  if (pieceId) {
    const exists = await db.jewelryItem.findUnique({ where: { id: pieceId }, select: { id: true } });
    if (!exists) return Response.json({ error: "notFound" }, { status: 404 });
  }

  try {
    const stored = await processAndStoreImage(Buffer.from(await file.arrayBuffer()), folder, file.name);
    if (!pieceId) return Response.json({ image: stored });

    const image = await db.$transaction(async (tx) => {
      const agg = await tx.jewelryImage.aggregate({
        where: { jewelryItemId: pieceId },
        _max: { sortOrder: true },
        _count: { _all: true },
      });
      return tx.jewelryImage.create({
        data: {
          jewelryItemId: pieceId,
          url: stored.url,
          storageKey: stored.key,
          width: stored.width,
          height: stored.height,
          sortOrder: (agg._max.sortOrder ?? -1) + 1,
          isPrimary: agg._count._all === 0,
        },
      });
    });
    revalidateTag(CATALOG_TAG, { expire: 0 });
    return Response.json({ image });
  } catch (error) {
    if (error instanceof ImageUploadError) {
      return Response.json({ error: error.code }, { status: error.code === "tooLarge" ? 413 : 415 });
    }
    console.error("[upload] failed", error);
    return Response.json({ error: "failed" }, { status: 500 });
  }
}
