import Image from "next/image";
import Link from "next/link";
import { GemMark } from "@/components/brand/logo";
import { imageAlt } from "@/components/home/image-alt";
import { Emphasis, Eyebrow, Prose } from "@/components/ui/typography";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";
import type { StoredImage } from "@/lib/types";
import { isSampleImage } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* 5 — Arrive at the store                                             */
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
    <section aria-labelledby="store-title" className="vitrine relative overflow-hidden py-24 sm:py-32 lg:py-36">
      <GemMark className="pointer-events-none absolute top-24 size-[30rem] text-gold/[0.03] end-[-6rem]" strokeWidth={0.35} />
      <div className="shell relative grid items-center gap-12 lg:grid-cols-12 lg:gap-12">
        <div className="lg:col-span-6 lg:col-start-7">
          <figure>
            {image ? (
              <div className="frame relative aspect-[5/4] lg:aspect-[4/5]">
                <Image
                  src={image.url}
                  alt={imageAlt(locale, image, title)}
                  fill
                  sizes="(min-width: 1024px) 45vw, 92vw"
                  quality={80}
                  className="object-cover"
                />
              </div>
            ) : (
              <div className="frame aspect-[5/4] bg-ink-2 lg:aspect-[4/5]" />
            )}
            {image && !isSampleImage(image) && (
              <figcaption className="mt-4 flex items-center justify-between text-xs text-mist">
                <span>{t.brand.name}</span>
                <span>{t.brand.location}</span>
              </figcaption>
            )}
          </figure>
        </div>
        <div className="lg:col-span-5 lg:col-start-1 lg:row-start-1">
          <Eyebrow index={5}>{t.home.storeEyebrow}</Eyebrow>
          <h2 id="store-title" className="display mt-5 text-4xl text-ivory sm:text-5xl">
            <Emphasis text={title} />
          </h2>
          <p className="mt-3 text-sm text-gold/85 [:lang(ar)_&]:text-base">{t.brand.location}</p>
          <Prose text={text} className="mt-5 max-w-lg" />
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={`/${locale}/about`} className="btn btn-outline">
              {t.home.aboutLink}
            </Link>
            <Link href={`/${locale}/contact`} className="btn btn-gold">
              {t.nav.contact}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
