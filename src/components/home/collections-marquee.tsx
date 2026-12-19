import Link from "next/link";
import { pick, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";
import type { CollectionDTO } from "@/lib/types";

/** STUB — endless band of collection names linking to each collection (replaced by the home-story owner). */
export function CollectionsMarquee({ locale, t, collections }: { locale: Locale; t: Dictionary; collections: CollectionDTO[] }) {
  if (collections.length === 0) return null;
  return (
    <nav aria-label={t.ui.marqueeLabel} className="border-y border-line/50 py-6">
      <ul className="shell flex flex-wrap gap-6">
        {collections.map((c) => (
          <li key={c.id}>
            <Link href={`/${locale}/collections/${c.slug}`} className="font-display text-3xl text-ivory">
              {pick(locale, c.nameAr, c.nameEn)}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
