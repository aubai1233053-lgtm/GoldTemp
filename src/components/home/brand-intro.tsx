import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { BrandMark } from "@/components/brand/logo";
import { imageAlt } from "@/components/home/image-alt";
import { ArchFrame, ArchImage } from "@/components/motion/arch";
import { Magnetic } from "@/components/motion/magnetic";
import { ScrollFill } from "@/components/motion/scroll-fill";
import { SplitReveal } from "@/components/motion/split-reveal";
import { Eyebrow } from "@/components/ui/typography";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";
import type { StoredImage } from "@/lib/types";

/* ------------------------------------------------------------------ */
/* Chapter one — meet the house                                        */
/* A tall arch with a mihrab outline and, set into its lower corner,   */
/* a small arch on a mat like a jewel in its box. The title rises; the */
/* paragraph brightens word by word as it is read.                     */
/* ------------------------------------------------------------------ */

export function BrandIntro({
  locale,
  t,
  title,
  text,
  image,
  detailImage,
}: {
  locale: Locale;
  t: Dictionary;
  title: string;
  text: string;
  image: StoredImage | null;
  detailImage: StoredImage | null;
}) {
  return (
    <section id="intro" aria-labelledby="intro-title" className="story-intro vitrine relative scroll-mt-24 overflow-clip py-24 sm:py-32 lg:pb-28 lg:pt-44">
      <div className="shell grid gap-y-16 sm:gap-y-20 lg:grid-cols-12 lg:gap-x-12">
        {/* Photographs: the big arch at the reading start, the detail arch overlapping its lower inner corner. */}
        <div className="relative pb-[16%] pe-[14%] sm:pe-[22%] lg:col-span-6 lg:pe-[13%] xl:col-span-6">
          {image ? (
            <ArchImage
              src={image.url}
              alt={imageAlt(locale, image, title)}
              sizes="(min-width: 1024px) 40vw, (min-width: 640px) 70vw, 82vw"
              quality={80}
              className="aspect-[4/5] w-full"
              gap={12}
              parallax={0.08}
            />
          ) : (
            <ArchFrame className="aspect-[4/5] w-full" gap={12}>
              <ArchPlaceholder />
            </ArchFrame>
          )}

          {detailImage && (
            <div className="story-detail absolute bottom-0 end-0 w-[42%] sm:w-[36%] lg:w-[40%]">
              <div className="arch-mask story-mat">
                <ArchImage
                  src={detailImage.url}
                  alt={imageAlt(locale, detailImage, title)}
                  sizes="(min-width: 1024px) 16vw, 36vw"
                  quality={80}
                  className="aspect-[3/4] w-full"
                  gap={6}
                  delay={0.5}
                  amount={0.3}
                />
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 lg:col-start-8 lg:self-center lg:pb-[8%]">
          <Eyebrow>{t.home.introEyebrow}</Eyebrow>
          <SplitReveal
            as="h2"
            id="intro-title"
            text={title}
            className="display mt-6 text-[2.75rem] text-ivory sm:text-6xl xl:text-[5.25rem] [:lang(ar)_&]:xl:text-[4.75rem]"
          />
          <ScrollFill
            text={text}
            from={0.16}
            className="mt-10 max-w-xl text-[1.1875rem] leading-[1.65] text-ivory sm:text-[1.3125rem] [:lang(ar)_&]:text-[1.25rem] [:lang(ar)_&]:leading-[1.95] sm:[:lang(ar)_&]:text-[1.375rem]"
          />
          <Magnetic className="mt-12 inline-flex">
            <Link href={`/${locale}/about`} className="btn btn-outline">
              {t.hero.story}
              <ArrowRight aria-hidden="true" className="flip-rtl size-4" strokeWidth={1.5} />
            </Link>
          </Magnetic>
        </div>
      </div>
    </section>
  );
}

/** No photo yet: an empty arch holding the emblem, faintly. */
export function ArchPlaceholder() {
  return (
    <div className="absolute inset-0 grid place-items-center">
      <div className="w-1/3 max-w-40 opacity-[0.14]">
        <BrandMark />
      </div>
    </div>
  );
}
