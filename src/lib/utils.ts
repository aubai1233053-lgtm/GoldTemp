/** Join class names, skipping falsy values. */
export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}

/** True for the bundled, illustrative photographs (not uploaded by the store). */
export function isSampleImage(image: { url: string; key?: string | null } | null | undefined): boolean {
  return Boolean(image && !image.key && image.url.startsWith("/samples/"));
}

/** URL-safe slug from English text. Falls back to a short random suffix for non-Latin input. */
export function slugify(input: string): string {
  const slug = input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
  return slug || `piece-${Math.random().toString(36).slice(2, 8)}`;
}

/** Splits text on *asterisks* into plain and highlighted parts. */
export function splitEmphasis(text: string): { text: string; em: boolean }[] {
  return text
    .split(/(\*[^*]+\*)/g)
    .filter(Boolean)
    .map((part) =>
      part.startsWith("*") && part.endsWith("*") && part.length > 2
        ? { text: part.slice(1, -1), em: true }
        : { text: part, em: false },
    );
}

export function stripEmphasis(text: string): string {
  return text.replace(/\*/g, "");
}

/** Paragraphs from multi-line admin text. */
export function paragraphs(text: string): string[] {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

export function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trimEnd()}…`;
}

export function siteUrl(): string {
  const fromEnv = process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "");
  return (fromEnv || "http://localhost:3100").replace(/\/+$/, "");
}
