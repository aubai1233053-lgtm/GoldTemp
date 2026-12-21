import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/site/page-header";
import { PageHydrated } from "@/components/site/page-hydrated";
import { Reveal } from "@/components/ui/reveal";
import { getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";
import { getSampleImagesInUse } from "@/lib/data/credits";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[locale]/credits">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getDictionary(locale);
  return {
    ...pageMetadata({ locale, path: "/credits", title: t.meta.creditsTitle, description: t.credits.intro }),
    robots: { index: false, follow: true },
  };
}

export default async function CreditsPage({ params }: PageProps<"/[locale]/credits">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const credits = await getSampleImagesInUse();

  return (
    <>
      <PageHeader eyebrow={t.footer.credits} title={t.credits.title} intro={credits.length > 0 ? t.credits.intro : t.credits.none} />
      {credits.length > 0 && (
        <section className="shell pb-32">
          <Reveal y={16}>
            <ul className="border-t border-line">
              {credits.map((c) => (
                <li
                  key={c.file}
                  className="credit-row grid grid-cols-[4.25rem_minmax(0,1fr)] items-center gap-x-5 gap-y-1 py-5 text-sm sm:grid-cols-[5rem_minmax(0,5fr)_minmax(0,4fr)_minmax(0,3fr)] sm:gap-x-8 sm:py-6"
                >
                  <div className="credit-thumb row-span-3 aspect-square w-full self-start sm:row-span-1 sm:self-center">
                    <Image src={c.file} alt="" fill sizes="80px" quality={70} className="object-cover" />
                  </div>
                  <p className="credit-title font-[family-name:var(--font-bodoni)] text-lg leading-snug text-ivory sm:text-xl" lang="en" dir="ltr">
                    {c.sourceUrl ? (
                      <a href={c.sourceUrl} target="_blank" rel="noopener noreferrer" className="credit-title-link">
                        {c.title || c.file}
                      </a>
                    ) : (
                      c.title || c.file
                    )}
                  </p>
                  <p className="text-mist">
                    {t.credits.by}{" "}
                    <span lang="en" dir="ltr">
                      {c.creatorUrl ? (
                        <a href={c.creatorUrl} target="_blank" rel="noopener noreferrer" className="credit-link text-ivory hover:text-gold-light focus-visible:text-gold-light light:hover:text-gold-dark light:focus-visible:text-gold-dark">
                          {c.creator}
                        </a>
                      ) : (
                        c.creator
                      )}
                    </span>
                    {c.provider && <span> · {c.provider}</span>}
                  </p>
                  <p className="text-mist sm:text-end">
                    {t.credits.license}:{" "}
                    <span lang="en" dir="ltr">
                      {c.licenseUrl ? (
                        <a href={c.licenseUrl} target="_blank" rel="noopener noreferrer" className="credit-link text-gold-light hover:text-ivory focus-visible:text-ivory light:text-gold-dark light:hover:text-ivory light:focus-visible:text-ivory">
                          {c.license}
                        </a>
                      ) : (
                        c.license
                      )}
                    </span>
                    {c.modifications && (
                      <span className="mt-0.5 block text-xs text-mist" lang="en">
                        {c.modifications}
                      </span>
                    )}
                  </p>
                  <span aria-hidden="true" className="credit-rule pointer-events-none absolute inset-x-0 bottom-0 h-px bg-line" />
                </li>
              ))}
            </ul>
          </Reveal>
        </section>
      )}
      <PageHydrated />
    </>
  );
}
