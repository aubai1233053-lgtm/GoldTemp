import Link from "next/link";
import { CollectionTile } from "@/components/catalog/collection-tile";
import { Eyebrow } from "@/components/ui/typography";
import type { Locale } from "@/i18n/config";
import { plural, type Dictionary } from "@/i18n";
import { coverFor } from "@/lib/catalog-helpers";
import type { CollectionDTO, PieceDTO } from "@/lib/types";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* 2 — Walk the collections                                            */
/* ------------------------------------------------------------------ */

type Row = { items: { collection: CollectionDTO; index: number }[]; spans: string[]; height: string };

function layoutRows(collections: CollectionDTO[]): Row[] {
  const pattern = [2, 2, 3];
  const rows: Row[] = [];
  let i = 0;
  let p = 0;
  while (i < collections.length) {
    const remaining = collections.length - i;
    let size = pattern[p % pattern.length];
    if (size > remaining) size = remaining;
    const items = collections.slice(i, i + size).map((collection, k) => ({ collection, index: i + k }));
    let spans: string[];
    let height = "h-[24rem] sm:h-[30rem] lg:h-[34rem]";
    if (size === 1) {
      spans = ["lg:col-span-12"];
      height = "h-[24rem] sm:h-[28rem] lg:h-[30rem]";
    } else if (size === 2) {
      spans = p % 2 === 0 ? ["lg:col-span-7", "lg:col-span-5"] : ["lg:col-span-5", "lg:col-span-7"];
    } else {
      spans = ["lg:col-span-4", "lg:col-span-4", "lg:col-span-4"];
      height = "h-[24rem] sm:h-[28rem] lg:h-[28rem]";
    }
    rows.push({ items, spans, height });
    i += size;
    p += 1;
  }
  return rows;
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
  const rows = layoutRows(collections);

  return (
    <section aria-labelledby="collections-title" className="relative overflow-hidden border-t border-line/50 bg-ink py-24 sm:py-32">
      <div className="shell relative">
        <div className="mx-auto max-w-2xl text-center">
          <Eyebrow index={2} className="justify-center">
            {t.home.collectionsEyebrow}
          </Eyebrow>
          <h2 id="collections-title" className="display mt-5 text-4xl text-ivory sm:text-5xl xl:text-6xl">
            {t.home.collectionsTitle}
          </h2>
          <p className="mx-auto mt-5 max-w-lg text-base leading-[1.75] text-mist [:lang(ar)_&]:text-lg [:lang(ar)_&]:leading-[1.9]">
            {t.home.collectionsText}
          </p>
        </div>

        <div className="mt-14 space-y-5 lg:mt-16 lg:space-y-7">
          {rows.map((row, r) => (
            <div key={r} className="grid gap-5 lg:grid-cols-12 lg:gap-7">
              {row.items.map(({ collection, index }, k) => (
                <div key={collection.id} className={cn(row.spans[k])}>
                  <CollectionTile
                    collection={collection}
                    locale={locale}
                    index={index}
                    cover={coverFor(collection, pieces)}
                    exploreLabel={t.home.exploreCollection}
                    countLabel={plural(locale, collection.itemCount, t.collections.count)}
                    sizes={
                      row.spans[k] === "lg:col-span-12"
                        ? "100vw"
                        : row.spans[k] === "lg:col-span-7"
                          ? "(min-width: 1024px) 58vw, 100vw"
                          : "(min-width: 1024px) 40vw, 100vw"
                    }
                    heightClass={row.height}
                  />
                </div>
              ))}
            </div>
          ))}
        </div>

        <div className="mt-12 flex justify-center">
          <Link href={`/${locale}/collections`} className="btn btn-gold">
            {t.home.viewAllCollections}
          </Link>
        </div>
      </div>
    </section>
  );
}
