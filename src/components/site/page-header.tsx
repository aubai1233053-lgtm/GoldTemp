import type { CSSProperties, ReactNode } from "react";
import { SplitReveal } from "@/components/motion/split-reveal";
import { ChromeArchMotif, ChromeBannerArch, ChromeHold, type NichePhoto } from "@/components/site/chrome-page-header";
import { Eyebrow } from "@/components/ui/typography";
import type { StoredImage } from "@/lib/types";
import { cn } from "@/lib/utils";

const delay = (s: number) => ({ "--chrome-d": `${s}s` }) as CSSProperties;

/** How many photographs the niche unveils in turn. */
const NICHE_PHOTOS = 4;

/** A small stable number from a string, so each page starts its niche on a different photograph. */
function seedOf(text: string): number {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) >>> 0;
  return h;
}

/** The niche's photographs: the given ones, else the collections' covers, starting at a per-page offset. */
async function nichePhotos(niche: StoredImage[] | undefined, seed: string): Promise<NichePhoto[]> {
  // Imported on demand: a static import of the data layer (an async module) turned this header into
  // one too, and Turbopack then handed the pages an undefined PageHeader.
  const pool = niche ?? (await (await import("@/lib/data/catalog")).getCollections()).flatMap((c) => (c.cover ? [c.cover] : []));
  const urls = [...new Set(pool.map((p) => p.url))];
  if (urls.length === 0) return [];
  const start = seedOf(seed) % urls.length;
  const turned = [...urls.slice(start), ...urls.slice(0, start)];
  return turned.slice(0, NICHE_PHOTOS).map((url) => ({ url }));
}

/**
 * Editorial page opening used by inner pages. The title rises word by word as the page opens (after
 * the intro loader); the eyebrow and intro follow. With an image, the photograph stands in a tall
 * arch beside the title and settles into place. Without one, a stepped niche of gold arches draws
 * itself at the end side and opens onto the house's photographs, unveiling one over another (`niche`,
 * by default the collections' covers; phones show only the title). Compact: only a soft light, the
 * page below has its own arches.
 */
export async function PageHeader({
  eyebrow,
  title,
  intro,
  image,
  imageAlt = "",
  niche,
  children,
  className,
  compact = false,
}: {
  eyebrow: string;
  title: string;
  intro?: string;
  image?: StoredImage | null;
  imageAlt?: string;
  /** Photographs for the niche of a header without `image` (default: the collections' covers). */
  niche?: StoredImage[];
  children?: ReactNode;
  className?: string;
  /** Tighter vertical rhythm for dense pages (e.g. contact). */
  compact?: boolean;
}) {
  const withNiche = !image && !compact;
  const photos = withNiche ? await nichePhotos(niche, title) : [];
  return (
    <header
      className={cn(
        "chrome-ph grain relative isolate overflow-clip",
        image
          ? "chrome-ph--image pt-28 pb-16 sm:pt-32 sm:pb-20 lg:pt-36 lg:pb-24"
          : compact
            ? "pt-32 pb-10 sm:pt-36 sm:pb-14"
            : "pt-40 pb-16 sm:pt-48 sm:pb-20 lg:pb-24",
        className,
      )}
    >
      {withNiche && <ChromeArchMotif photos={photos} />}
      {!image && (
        <div
          aria-hidden="true"
          className={cn("chrome-ph-glow pointer-events-none absolute inset-x-0 top-0 -z-10 h-[34rem]", withNiche && "chrome-ph-glow--phone")}
        />
      )}
      <div className={cn("shell relative", image && "grid items-end gap-10 lg:grid-cols-12 lg:gap-14")}>
        <ChromeHold
          className={cn(
            "relative",
            image ? "lg:col-span-7 lg:col-start-1 lg:row-start-1 lg:pb-6" : compact ? "max-w-2xl" : "chrome-ph-text",
          )}
        >
          <div className="chrome-ph-fade" data-reveal="" style={delay(0.05)}>
            <Eyebrow>{eyebrow}</Eyebrow>
          </div>
          <SplitReveal
            as="h1"
            text={title}
            trigger="load"
            delay={0.12}
            stagger={0.08}
            duration={1.1}
            className={cn(
              "display text-ivory",
              // Ruqaa's tall strokes (alif, lam) rise well above the line box: keep them off the eyebrow.
              compact
                ? "mt-5 text-[2.5rem] sm:text-5xl lg:text-[3.5rem] [:lang(ar)_&]:mt-[calc(1.25rem+0.38em)]"
                : "mt-6 text-[2.75rem] sm:mt-7 sm:text-6xl lg:text-7xl xl:text-[5.5rem] [:lang(ar)_&]:mt-[calc(1.5rem+0.38em)] sm:[:lang(ar)_&]:mt-[calc(1.75rem+0.38em)]",
            )}
          />
          {intro && (
            <p
              data-reveal=""
              style={delay(compact ? 0.45 : 0.6)}
              className={cn(
                "chrome-ph-fade max-w-xl leading-[1.75] text-ivory/75 [:lang(ar)_&]:leading-[1.9]",
                // …and its descenders (ي، ج) hang below it: a little more air above the intro in Arabic.
                compact
                  ? "mt-4 text-sm sm:text-base [:lang(ar)_&]:mt-7"
                  : "mt-7 text-base sm:text-lg [:lang(ar)_&]:mt-9 [:lang(ar)_&]:text-lg",
              )}
            >
              {intro}
            </p>
          )}
          {children}
        </ChromeHold>
        {/* After the heading in reading order; on phones it still opens the page, above the title. */}
        {image && (
          <div className="order-first ms-auto w-[86%] sm:w-[70%] lg:order-none lg:col-span-5 lg:col-start-8 lg:row-start-1 lg:w-full">
            <ChromeBannerArch image={image} alt={imageAlt} />
          </div>
        )}
      </div>
    </header>
  );
}
