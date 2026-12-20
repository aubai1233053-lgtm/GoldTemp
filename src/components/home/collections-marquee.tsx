import Link from "next/link";
import { Marquee } from "@/components/motion/marquee";
import { otherLocale, pick, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";
import type { CollectionDTO } from "@/lib/types";

/**
 * The band right after the hero: every collection name in huge display type, alternating hollow
 * (a gold hairline around the letters) and solid, separated by the brand rhombus, each one a link to
 * its collection. The counterpart in the other language rides beside it, small, like a hallmark.
 * Hover / keyboard focus pours molten light through the letters. Scroll speed pushes the band.
 * Reduced motion and no-JS: one centred, wrapping row (Marquee + home.css).
 */
export function CollectionsMarquee({ locale, t, collections }: { locale: Locale; t: Dictionary; collections: CollectionDTO[] }) {
  if (collections.length === 0) return null;
  const other = otherLocale(locale);

  return (
    <div className="cm relative">
      <div aria-hidden="true" className="hairline cm-rule" />
      <Marquee label={t.ui.marqueeLabel} duration={Math.max(36, collections.length * 9)} gap="var(--cm-gap)" className="cm-band">
        <ul className="cm-list">
          {collections.map((c, i) => {
            const name = pick(locale, c.nameAr, c.nameEn);
            const counterpart = pick(other, c.nameAr, c.nameEn);
            return (
              <li key={c.id} className="cm-item">
                <Link href={`/${locale}/collections/${c.slug}`} className="cm-link" data-variant={i % 2 === 0 ? "hollow" : "solid"}>
                  <span className="cm-name">{name}</span>
                  {counterpart && counterpart !== name && (
                    <span aria-hidden="true" className="cm-counter" lang={other} dir={other === "ar" ? "rtl" : "ltr"}>
                      {counterpart}
                    </span>
                  )}
                </Link>
                <span aria-hidden="true" className="cm-rhombus" />
              </li>
            );
          })}
        </ul>
      </Marquee>
      <div aria-hidden="true" className="hairline cm-rule" />
    </div>
  );
}
