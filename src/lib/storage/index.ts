import "server-only";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * Storage abstraction. Image bytes never go into PostgreSQL: the database only stores the
 * resulting public URL, the storage key (for deletion) and dimensions.
 *
 * - local: files are written to UPLOAD_DIR and served by the /media/[...path] route.
 * - blob:  files are uploaded to a public Vercel Blob store. Authenticates with BLOB_READ_WRITE_TOKEN,
 *          or on Vercel with OIDC (BLOB_STORE_ID, set automatically when a store is connected).
 */
export interface StorageDriver {
  readonly name: "local" | "blob";
  put(key: string, data: Buffer, contentType: string): Promise<{ url: string; key: string }>;
  delete(key: string): Promise<void>;
}

export function uploadDir(): string {
  // Uploaded files are runtime data, not part of the build output.
  return path.resolve(/*turbopackIgnore: true*/ process.cwd(), process.env.UPLOAD_DIR || ".uploads");
}

const localDriver: StorageDriver = {
  name: "local",
  async put(key, data) {
    const target = path.join(/*turbopackIgnore: true*/ uploadDir(), ...key.split("/"));
    if (!target.startsWith(uploadDir() + path.sep)) throw new Error("Invalid storage key");
    await mkdir(path.dirname(target), { recursive: true });
    await writeFile(target, data);
    return { url: `/media/${key}`, key: `local:${key}` };
  },
  async delete(key) {
    const relative = key.replace(/^local:/, "");
    const target = path.join(/*turbopackIgnore: true*/ uploadDir(), ...relative.split("/"));
    if (relative.includes("..") || !target.startsWith(uploadDir() + path.sep)) return;
    await unlink(target).catch(() => undefined);
  },
};

const blobDriver: StorageDriver = {
  name: "blob",
  async put(key, data, contentType) {
    const { put } = await import("@vercel/blob");
    const blob = await put(key, data, {
      access: "public",
      contentType,
      addRandomSuffix: false,
      cacheControlMaxAge: 60 * 60 * 24 * 365,
    });
    return { url: blob.url, key: `blob:${blob.url}` };
  },
  async delete(key) {
    const { del } = await import("@vercel/blob");
    await del(key.replace(/^blob:/, "")).catch(() => undefined);
  },
};

function hasBlobCredentials(): boolean {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
}

export function getStorage(): StorageDriver {
  const configured = process.env.STORAGE_DRIVER;
  if (configured === "blob" || (!configured && hasBlobCredentials())) {
    if (!hasBlobCredentials()) {
      throw new Error("STORAGE_DRIVER=blob requires a connected Vercel Blob store (BLOB_READ_WRITE_TOKEN or BLOB_STORE_ID).");
    }
    return blobDriver;
  }
  if (process.env.VERCEL && configured !== "local") {
    // Vercel functions have a read-only, ephemeral file system: uploads must go to Blob.
    throw new Error("Image uploads on Vercel require a connected public Vercel Blob store.");
  }
  return localDriver;
}

/** Deletes a stored file. Bundled sample images (no key) are never touched. */
export async function deleteStoredFile(key: string | null | undefined): Promise<void> {
  if (!key) return;
  const driver = key.startsWith("blob:") ? blobDriver : key.startsWith("local:") ? localDriver : null;
  if (driver) await driver.delete(key);
}
