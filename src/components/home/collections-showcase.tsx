import Link from "next/link";
import { ColonnadeArcade, type ColonnadeItem } from "@/components/home/colonnade-arcade";
import { SplitReveal } from "@/components/motion/split-reveal";
import { Eyebrow } from "@/components/ui/typography";
import { pick, type Locale } from "@/i18n/config";
import { plural, type Dictionary } from "@/i18n";
import { coverFor } from "@/lib/catalog-helpers";
import type { CollectionDTO, PieceDTO } from "@/lib/types";

/* ------------------------------------------------------------------ */
/* The Colonnade — walk the collections                                */
/* ------------------------------------------------------------------ */

/** Strings not yet in the dictionaries (to be moved there by the foundation owner). */
const copy = {
  ar: { cursor: "استكشف", hint: "اسحب للاستكشاف" },
  en: { cursor: "Explore", hint: "Swipe to explore" },
} as const;

/** Molten emphasis on the title's last word, unless the text already carries its own *emphasis*. */
function withEmphasis(title: string): string {
  if (title.includes("*")) return title;
  const words = title.trim().split(/\s+/);
  if (words.length < 2) return title;
  return `${words.slice(0, -1).join(" ")} *${words[words.length - 1]}*`;
}

export function CollectionsShowcase({
  locale,
  t,
  collections,
  pieces,
}: {
  locale: Locale;
  t: Dictionary;
  collections: CollectionDTO[];
  pieces: PieceDTO[];
}) {
  if (collections.length === 0) return null;
  const local = copy[locale];

  const items: ColonnadeItem[] = collections.map((collection) => {
    const name = pick(locale, collection.nameAr, collection.nameEn);
    const cover = coverFor(collection, pieces);
    return {
      id: collection.id,
      href: `/${locale}/collections/${collection.slug}`,
      name,
      count: plural(locale, collection.itemCount, t.collections.count),
      cover: cover
        ? {
            url: cover.url,
            alt: pick(locale, cover.altAr, cover.altEn) || name,
            ratio: cover.width > 0 && cover.height > 0 ? cover.width / cover.height : 1.4,
          }
        : null,
    };
  });

  const allHref = `/${locale}/collections`;

  return (
    <section aria-labelledby="collections-title" className="colonnade relative bg-ink pt-24 pb-20 sm:pt-32 sm:pb-24 lg:pt-36 lg:pb-20">
      <div className="shell">
        <div className="grid gap-y-7 lg:grid-cols-12 lg:items-end lg:gap-x-10">
          <div className="lg:col-span-7">
            <Eyebrow>{t.home.collectionsEyebrow}</Eyebrow>
            <SplitReveal
              as="h2"
              id="collections-title"
              text={withEmphasis(t.home.collectionsTitle)}
              className="display mt-6 text-[2.75rem] text-ivory sm:text-6xl lg:text-[4.5rem] xl:text-[5.25rem] [:lang(ar)_&]:text-[2.6rem] sm:[:lang(ar)_&]:text-[3.4rem] lg:[:lang(ar)_&]:text-[4rem] xl:[:lang(ar)_&]:text-[4.5rem]"
            />
          </div>
          <div className="lg:col-span-4 lg:col-start-9 lg:pb-3">
            <p className="max-w-md text-base leading-[1.75] text-mist [:lang(ar)_&]:text-lg [:lang(ar)_&]:leading-[1.9]">
              {t.home.collectionsText}
            </p>
            <Link href={allHref} className="btn btn-outline mt-8 hidden lg:inline-flex">
              {t.home.viewAllCollections}
            </Link>
          </div>
        </div>
      </div>

      <div className="mt-12 sm:mt-14 lg:mt-20">
        <ColonnadeArcade items={items} exploreLabel={t.home.exploreCollection} cursorLabel={local.cursor} hintLabel={local.hint} />
      </div>

      <div className="shell mt-10 lg:hidden">
        <Link href={allHref} className="btn btn-outline">
          {t.home.viewAllCollections}
        </Link>
      </div>
    </section>
  );
}
