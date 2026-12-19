import Image from "next/image";
import Link from "next/link";
import { imageAlt } from "@/components/home/image-alt";
import { Emphasis, Eyebrow, Prose } from "@/components/ui/typography";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";
import type { StoredImage } from "@/lib/types";

/* ------------------------------------------------------------------ */
/* 1 — Meet the house                                                  */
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
    <section id="intro" aria-labelledby="intro-title" className="vitrine relative scroll-mt-24 overflow-hidden py-20 sm:py-28 lg:py-32">
      <div className="shell grid items-center gap-10 lg:grid-cols-12 lg:gap-12 lg:gap-y-0">
        <div className="relative lg:col-span-6">
          {image ? (
            <div className="frame relative aspect-[4/5]">
              <Image
                src={image.url}
                alt={imageAlt(locale, image, title)}
                fill
                sizes="(min-width: 1024px) 42vw, 90vw"
                quality={80}
                className="object-cover"
              />
            </div>
          ) : (
            <div className="frame aspect-[4/5] bg-ink-2" />
          )}
          {detailImage && (
            <div className="absolute -bottom-8 w-[38%] end-[-3%] sm:-bottom-10 sm:end-[-5%]">
              <div className="frame relative aspect-square ring-8 ring-ink">
                <Image
                  src={detailImage.url}
                  alt={imageAlt(locale, detailImage, title)}
                  fill
                  sizes="(min-width: 1024px) 18vw, 40vw"
                  quality={80}
                  className="object-cover"
                />
              </div>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 lg:col-start-8">
          <Eyebrow index={1}>{t.home.introEyebrow}</Eyebrow>
          <h2 id="intro-title" className="display mt-5 text-4xl text-ivory sm:text-5xl xl:text-6xl">
            <Emphasis text={title} />
          </h2>
          <Prose text={text} className="mt-5 max-w-lg" />
          <Link href={`/${locale}/about`} className="btn btn-outline mt-8">
            {t.hero.story}
          </Link>
        </div>
      </div>
    </section>
  );
}
