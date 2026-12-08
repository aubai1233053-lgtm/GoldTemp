import "server-only";
import manifest from "@/data/sample-images.json";
import { getCatalog, getSettings } from "./catalog";

export type SampleImageCredit = {
  file: string;
  title: string;
  creator: string;
  creatorUrl?: string;
  sourceUrl: string;
  provider: string;
  license: string;
  licenseUrl?: string;
  modifications?: string;
};

type ManifestEntry = Partial<SampleImageCredit> & { file: string };

const entries = (manifest as { images: ManifestEntry[] }).images ?? [];
const byFile = new Map(entries.map((e) => [e.file, e]));

/**
 * Attribution for the bundled sample photographs that are still referenced by the site.
 * Once the owner replaces every sample image, this returns an empty list and the
 * credits link disappears from the footer automatically.
 */
export async function getSampleImagesInUse(): Promise<SampleImageCredit[]> {
  const [settings, catalog] = await Promise.all([getSettings(), getCatalog()]);
  const urls = new Set<string>();
  for (const img of [
    settings.heroImage,
    settings.introImage,
    settings.editorialImage,
    settings.storeImage,
    settings.aboutImage,
    settings.aboutImage2,
  ]) {
    if (img) urls.add(img.url);
  }
  for (const c of catalog.collections) if (c.cover) urls.add(c.cover.url);
  for (const p of catalog.pieces) for (const img of p.images) urls.add(img.url);

  const credits: SampleImageCredit[] = [];
  for (const url of urls) {
    if (!url.startsWith("/samples/")) continue;
    const entry = byFile.get(url);
    if (!entry) continue;
    credits.push({
      file: entry.file,
      title: entry.title ?? "",
      creator: entry.creator ?? "",
      creatorUrl: entry.creatorUrl,
      sourceUrl: entry.sourceUrl ?? "",
      provider: entry.provider ?? "",
      license: entry.license ?? "",
      licenseUrl: entry.licenseUrl,
      modifications: entry.modifications,
    });
  }
  return credits.sort((a, b) => a.file.localeCompare(b.file));
}
