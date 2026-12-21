import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SplitReveal } from "@/components/motion/split-reveal";
import { ContactForm } from "@/components/site/contact-form";
import { PageHeader } from "@/components/site/page-header";
import { PageHydrated } from "@/components/site/page-hydrated";
import { StoreActions, StoreDetails, StoreHours, StoreMap } from "@/components/site/visit-store";
import { Reveal } from "@/components/ui/reveal";
import { Eyebrow } from "@/components/ui/typography";
import { getDictionary } from "@/i18n";
import { isLocale } from "@/i18n/config";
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

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(jewelryStoreJsonLd(settings, locale, settings.heroImage)) }} />
      <PageHeader eyebrow={t.contact.eyebrow} title={t.contact.title} intro={t.contact.intro} compact />

      <section className="contact relative isolate pb-24 sm:pb-32">
        <div aria-hidden="true" className="contact-aura" />
        <div className="shell grid gap-x-12 gap-y-16 lg:grid-cols-12 lg:grid-rows-[auto_1fr] xl:gap-x-20">
          {/* Write to us — composed into a WhatsApp message */}
          <div className="lg:col-span-7 lg:row-start-1">
            <Eyebrow>{t.contact.formEyebrow}</Eyebrow>
            <SplitReveal
              as="h2"
              text={t.contact.formTitle}
              className="display mt-5 text-[2.6rem] text-ivory sm:text-5xl lg:text-6xl [:lang(ar)_&]:text-5xl lg:[:lang(ar)_&]:text-6xl"
            />
            <div className="mt-12 sm:mt-14">
              <ContactForm whatsapp={settings.whatsapp} />
            </div>
          </div>

          {/* The map in an arch, beside the form (stays in view on wide screens) */}
          <div className="lg:col-span-5 lg:col-start-8 lg:row-span-2 lg:row-start-1">
            <div className="lg:sticky lg:top-28">
              <StoreMap locale={locale} t={t} settings={settings} delay={0.1} className="contact-map mx-auto w-full" />
            </div>
          </div>

          {/* Address, phone, directions and opening hours */}
          <Reveal y={18} className="contact-store lg:col-span-7 lg:row-start-2">
            <div className="grid gap-x-12 gap-y-12 md:grid-cols-2">
              <div>
                <StoreDetails locale={locale} t={t} settings={settings} className="sm:grid-cols-2 md:grid-cols-1" />
                <StoreActions t={t} settings={settings} whatsapp={false} className="mt-10" />
              </div>
              <StoreHours locale={locale} t={t} settings={settings} headingLevel="h2" />
            </div>
          </Reveal>
        </div>
      </section>
      <PageHydrated />
    </>
  );
}
