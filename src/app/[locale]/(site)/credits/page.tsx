import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/site/page-header";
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
          <ul className="divide-y divide-line border-y border-line">
            {credits.map((c) => (
              <li key={c.file} className="grid gap-2 py-5 text-sm sm:grid-cols-12 sm:gap-6">
                <p className="text-ivory sm:col-span-5" lang="en" dir="ltr">
                  {c.sourceUrl ? (
                    <a href={c.sourceUrl} target="_blank" rel="noopener noreferrer" className="hover:text-gold-light">
                      {c.title || c.file}
                    </a>
                  ) : (
                    c.title || c.file
                  )}
                </p>
                <p className="text-mist sm:col-span-4">
                  {t.credits.by}{" "}
                  <span lang="en" dir="ltr">
                    {c.creatorUrl ? (
                      <a href={c.creatorUrl} target="_blank" rel="noopener noreferrer" className="text-ivory/80 hover:text-gold-light">
                        {c.creator}
                      </a>
                    ) : (
                      c.creator
                    )}
                  </span>
                  {c.provider && <span className="text-mist/70"> · {c.provider}</span>}
                </p>
                <p className="text-mist sm:col-span-3 sm:text-end">
                  {t.credits.license}:{" "}
                  <span lang="en" dir="ltr">
                    {c.licenseUrl ? (
                      <a href={c.licenseUrl} target="_blank" rel="noopener noreferrer" className="text-gold-light/90 hover:text-gold-light">
                        {c.license}
                      </a>
                    ) : (
                      c.license
                    )}
                  </span>
                  {c.modifications && <span className="block text-xs text-mist/70" lang="en">{c.modifications}</span>}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
