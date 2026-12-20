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
/* A shopfront, set symmetrically (chapter one is asymmetric): the     */
/* house name runs huge across the width like the sign over the door,  */
/* and the door — a tall arch — stands centred under it, its apex      */
/* tucked into the name's last line. Wide screens: the words flank the */
/* door at the reading start, the place and the links at the far side.*/
/* As the doorway scrolls up its two leaves swing open and one band of */
/* light crosses the gold. Narrower: sign, door, words, links, centred.*/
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
    <section aria-labelledby="store-title" className="story-store relative isolate overflow-clip py-24 sm:py-32 lg:py-36">
      <div className="shell relative">
        <header className="story-sign relative z-10 text-center">
          <Eyebrow className="justify-center">{t.home.storeEyebrow}</Eyebrow>
          <SplitReveal as="h2" id="store-title" text={title} className="story-name display mx-auto mt-6 text-ivory" />
        </header>

        <div className="story-front grid items-end gap-y-12 xl:grid-cols-[minmax(0,1fr)_minmax(0,27rem)_minmax(0,1fr)] xl:gap-x-20">
          <figure className="story-door relative mx-auto w-[80%] max-w-sm sm:w-[52%] xl:col-start-2 xl:row-start-1 xl:w-full xl:max-w-none">
            <div aria-hidden="true" className="story-door-light" />
            {image ? (
              <ArchImage
                src={image.url}
                alt={imageAlt(locale, image, title)}
                sizes="(min-width: 1280px) 432px, (min-width: 640px) 384px, 80vw"
                quality={80}
                className="story-door-arch aspect-[5/7] w-full"
                gap={14}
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

          {/* Flanking the door: the words on the reading-start side... */}
          <div className="story-words mx-auto max-w-md text-center xl:col-start-1 xl:row-start-1 xl:mx-0 xl:mb-[clamp(2.5rem,9svh,6rem)] xl:max-w-[21rem] xl:justify-self-end xl:text-start">
            <Prose text={text} className="text-[1.0625rem] [:lang(ar)_&]:text-[1.125rem]" />
          </div>

          {/* ...the place and the ways in on the other. */}
          <div className="story-ways flex flex-col items-center gap-7 xl:col-start-3 xl:row-start-1 xl:mb-[clamp(2.5rem,9svh,6rem)] xl:items-start xl:justify-self-start">
            <p className="flex items-center gap-4 text-gold light:text-gold-dark">
              <span aria-hidden="true" className="story-place-rule" />
              <span className="text-base [:lang(ar)_&]:text-lg">{t.brand.location}</span>
            </p>
            <div className="flex flex-wrap justify-center gap-3 xl:flex-col xl:items-start">
              <Magnetic>
                <Link href={`/${locale}/contact`} className="btn btn-gold">
                  {t.nav.contact}
                </Link>
              </Magnetic>
              <Magnetic>
                <Link href={`/${locale}/about`} className="btn btn-outline">
                  {t.home.aboutLink}
                </Link>
              </Magnetic>
            </div>
          </div>
        </div>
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
