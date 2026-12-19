import Link from "next/link";
import { ArchPlaceholder } from "@/components/home/brand-intro";
import { imageAlt } from "@/components/home/image-alt";
import { ArchFrame, ArchImage } from "@/components/motion/arch";
import { Magnetic } from "@/components/motion/magnetic";
import { Sheen } from "@/components/motion/sheen";
import { SplitReveal } from "@/components/motion/split-reveal";
import { Eyebrow, Prose } from "@/components/ui/typography";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";
import type { StoredImage } from "@/lib/types";
import { isSampleImage } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Last chapter — arrive at the store                                  */
/* A door, then the words: a tall arch at the reading start (the visit  */
/* band that follows puts its arch at the end, so the two alternate)   */
/* with warm light spilling from it. Once the arch has opened, one band */
/* of light crosses the photograph; afterwards the pointer carries it.  */
/* Phones: the words first, then the door.                              */
/* ------------------------------------------------------------------ */

export function StoreIntro({
  locale,
  t,
  title,
  text,
  image,
}: {
  locale: Locale;
  t: Dictionary;
  title: string;
  text: string;
  image: StoredImage | null;
}) {
  return (
    <section aria-labelledby="store-title" className="story-store relative isolate overflow-clip py-24 sm:py-32 lg:pb-32 lg:pt-44">
      <div className="shell relative grid items-center gap-y-16 lg:grid-cols-12 lg:gap-x-12">
        <div className="lg:col-span-6 lg:col-start-7 lg:row-start-1 lg:self-end lg:pb-[4%] xl:col-span-5 xl:col-start-8">
          <Eyebrow>{t.home.storeEyebrow}</Eyebrow>
          <SplitReveal
            as="h2"
            id="store-title"
            text={title}
            by="line"
            className="display mt-6 max-w-[14ch] text-[2.75rem] text-ivory sm:text-6xl xl:text-[5.25rem] [:lang(ar)_&]:max-w-[16ch] [:lang(ar)_&]:xl:text-[5rem]"
          />
          <p className="mt-8 flex items-center gap-4 text-gold light:text-gold-dark">
            <span aria-hidden="true" className="story-place-rule" />
            <span className="text-base [:lang(ar)_&]:text-lg">{t.brand.location}</span>
          </p>
          <Prose text={text} className="mt-8 max-w-lg" />
          <div className="mt-11 flex flex-wrap gap-3">
            <Magnetic>
              <Link href={`/${locale}/about`} className="btn btn-outline">
                {t.home.aboutLink}
              </Link>
            </Magnetic>
            <Magnetic>
              <Link href={`/${locale}/contact`} className="btn btn-gold">
                {t.nav.contact}
              </Link>
            </Magnetic>
          </div>
        </div>

        <figure className="story-door relative mx-auto w-[82%] max-w-md sm:w-[62%] lg:col-span-5 lg:col-start-1 lg:row-start-1 lg:w-full lg:max-w-none">
          <div aria-hidden="true" className="story-door-light" />
          {image ? (
            <ArchImage
              src={image.url}
              alt={imageAlt(locale, image, title)}
              sizes="(min-width: 1024px) 36vw, (min-width: 640px) 56vw, 80vw"
              quality={80}
              className="story-door-arch aspect-[5/7] w-full"
              gap={14}
              parallax={0.06}
            >
              <StoreDoors />
              <Sheen sweep intensity={0.9} className="absolute inset-0">
                <span className="block size-full" />
              </Sheen>
            </ArchImage>
          ) : (
            <ArchFrame className="story-door-arch aspect-[5/7] w-full" gap={14}>
              <ArchPlaceholder />
            </ArchFrame>
          )}
          {image && !isSampleImage(image) && (
            <figcaption className="mt-5 flex items-center gap-4 text-xs text-mist [:lang(ar)_&]:text-sm">
              <span>{t.brand.name}</span>
              <span aria-hidden="true" className="h-px flex-1 bg-line" />
              <span>{t.brand.location}</span>
            </figcaption>
          )}
        </figure>
      </div>
    </section>
  );
}

/** The door panel's engraved double arch (viewBox 100 x 140, the 5:7 doorway; archMaskPath geometry). */
const PANEL_OUTER =
  "M9,138 L9,54.92 C9,45.18 13.03,35.86 20.14,29.2 C28.97,20.93 39.04,14.11 50,9 C60.96,14.11 71.03,20.93 79.86,29.2 C86.97,35.86 91,45.18 91,54.92 L91,138 Z";
const PANEL_INNER =
  "M13,138 L13,54.44 C13,45.65 16.64,37.24 23.06,31.23 C31.02,23.77 40.11,17.61 50,13 C59.89,17.61 68.98,23.77 76.94,31.23 C83.36,37.24 87,45.65 87,54.44 L87,138 Z";

/**
 * Two lacquered door leaves inside the arch. They swing open, inwards, as the doorway scrolls up to
 * the middle of the screen (a CSS view timeline: no script, compositor-only), the warm light behind
 * grows as they part, and a band of light crosses the gold once they are open. Each leaf carries its
 * half of the engraved panel and a small rhombus pull at the seam. Decorative (aria-hidden). Only
 * where scroll timelines exist and motion is allowed; elsewhere the doorway is simply open (home.css).
 */
function StoreDoors() {
  const leaf = (side: "start" | "end") => (
    <span className="story-leaf" data-side={side}>
      <svg className="story-leaf-panel" viewBox="0 0 100 140" preserveAspectRatio="none" focusable="false">
        <path d={PANEL_OUTER} vectorEffect="non-scaling-stroke" />
        <path d={PANEL_INNER} vectorEffect="non-scaling-stroke" opacity="0.55" />
      </svg>
      <span className="story-leaf-pull" />
    </span>
  );
  return (
    <span aria-hidden="true" className="story-doors">
      {leaf("start")}
      {leaf("end")}
      <span className="story-door-ray" />
    </span>
  );
}
