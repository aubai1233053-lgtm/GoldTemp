import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MapPin, Navigation, Phone } from "lucide-react";
import { ContactForm } from "@/components/site/contact-form";
import { HoursTable } from "@/components/site/hours-table";
import { OpenStatus } from "@/components/site/open-status";
import { PageHeader } from "@/components/site/page-header";
import { hoursRows, StoreMap } from "@/components/site/visit-store";
import { Reveal } from "@/components/ui/reveal";
import { Eyebrow } from "@/components/ui/typography";
import { getDictionary } from "@/i18n";
import { isLocale, pick } from "@/i18n/config";
import { directionsHref, telHref } from "@/lib/business";
import { getSettings } from "@/lib/data/catalog";
import { jewelryStoreJsonLd, jsonLd, pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[locale]/contact">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getDictionary(locale);
  return pageMetadata({ locale, path: "/contact", title: t.meta.contactTitle, description: t.meta.contactDescription });
}

export default async function ContactPage({ params }: PageProps<"/[locale]/contact">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const t = getDictionary(locale);
  const settings = await getSettings();
  const address = pick(locale, settings.addressAr, settings.addressEn);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(jewelryStoreJsonLd(settings, locale, settings.heroImage)) }} />
      <PageHeader eyebrow={t.contact.eyebrow} title={t.contact.title} intro={t.contact.intro} compact />

      <section className="shell pb-16 sm:pb-20">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-12">
          <Reveal className="lg:col-span-7">
            <Eyebrow>{t.contact.formEyebrow}</Eyebrow>
            <h2 className="display mt-5 text-4xl text-ivory sm:text-5xl">{t.contact.formTitle}</h2>
            <div className="mt-8">
              <ContactForm whatsapp={settings.whatsapp} />
            </div>
          </Reveal>

          <Reveal delay={0.08} className="space-y-8 lg:col-span-5">
            <div className="border border-line bg-ink-2 p-6 sm:p-7">
              <ul className="space-y-5">
                <li>
                  <a href={telHref(settings.phone)} className="group flex items-start gap-3">
                    <Phone className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden="true" />
                    <span>
                      <span className="eyebrow block text-[0.62rem] [:lang(ar)_&]:text-xs">{t.contact.phone}</span>
                      <span className="mt-1 block text-ivory transition-colors group-hover:text-gold" dir="ltr">
                        {settings.phone}
                      </span>
                    </span>
                  </a>
                </li>
                <li>
                  <a
                    href={settings.googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-start gap-3"
                  >
                    <MapPin className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden="true" />
                    <span>
                      <span className="eyebrow block text-[0.62rem] [:lang(ar)_&]:text-xs">{t.contact.address}</span>
                      <span className="mt-1 block leading-relaxed text-ivory transition-colors group-hover:text-gold">
                        {address}
                      </span>
                    </span>
                  </a>
                </li>
              </ul>

              <div className="mt-7 border-t border-line pt-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="eyebrow">{t.contact.hours}</h2>
                  <OpenStatus hours={settings.openingHours} />
                </div>
                <HoursTable rows={hoursRows(locale, t, settings)} className="mt-2" />
              </div>
            </div>

            <div className="overflow-hidden border border-line">
              <StoreMap locale={locale} t={t} settings={settings} className="h-52 border-0 sm:h-60" />
              <div className="flex flex-wrap gap-3 border-t border-line bg-ink-2 p-4">
                <a href={directionsHref()} target="_blank" rel="noopener noreferrer" className="btn btn-gold min-h-11 px-4">
                  <Navigation className="size-4" aria-hidden="true" />
                  {t.contact.directions}
                </a>
                <a href={settings.googleMapsUrl} target="_blank" rel="noopener noreferrer" className="btn btn-outline min-h-11 px-4">
                  {t.contact.openInMaps}
                </a>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
