import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowUpRight, Mail, MapPin, Navigation, Phone } from "lucide-react";
import { WhatsAppIcon } from "@/components/icons/brand-icons";
import { ContactForm } from "@/components/site/contact-form";
import { HoursTable } from "@/components/site/hours-table";
import { OpenStatus } from "@/components/site/open-status";
import { PageHeader } from "@/components/site/page-header";
import { hoursRows, StoreMap } from "@/components/site/visit-store";
import { Reveal } from "@/components/ui/reveal";
import { Eyebrow } from "@/components/ui/typography";
import { getDictionary } from "@/i18n";
import { isLocale, pick } from "@/i18n/config";
import { directionsHref, telHref, whatsappDisplay, whatsappHref } from "@/lib/business";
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

  const cards = [
    {
      icon: <Phone className="size-5" aria-hidden="true" />,
      label: t.contact.phone,
      value: <span dir="ltr">{settings.phone}</span>,
      href: telHref(settings.phone),
      action: t.contact.callCta,
      external: false,
    },
    {
      icon: <WhatsAppIcon size={20} />,
      label: t.contact.whatsapp,
      value: <span dir="ltr">{whatsappDisplay(settings.whatsapp, settings.phone)}</span>,
      href: whatsappHref(settings.whatsapp, t.contact.defaultWhatsappMessage),
      action: t.contact.whatsappCta,
      external: true,
    },
    {
      icon: <MapPin className="size-5" aria-hidden="true" />,
      label: t.contact.address,
      value: <span>{address}</span>,
      href: settings.googleMapsUrl,
      action: t.contact.openInMaps,
      external: true,
    },
    ...(settings.email
      ? [
          {
            icon: <Mail className="size-5" aria-hidden="true" />,
            label: t.contact.email,
            value: <span dir="ltr">{settings.email}</span>,
            href: `mailto:${settings.email}`,
            action: settings.email,
            external: false,
          },
        ]
      : []),
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(jewelryStoreJsonLd(settings, locale, settings.heroImage)) }} />
      <PageHeader eyebrow={t.contact.eyebrow} title={t.contact.title} intro={t.contact.intro}>
        <p className="animate-fade-up mt-10 font-display text-2xl text-ivory/90 sm:text-3xl" style={{ animationDelay: "0.6s" }}>
          {t.brand.name}
          <span className="mt-1 block text-lg text-gold-light/80" lang={locale === "ar" ? "en" : "ar"}>
            {t.brand.nameAlt}
          </span>
        </p>
      </PageHeader>

      <section className="shell pb-24">
        <ul className={`grid gap-px overflow-hidden border border-line bg-line sm:grid-cols-2 ${cards.length > 3 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
          {cards.map((card, i) => (
            <Reveal as="li" key={card.label} delay={i * 0.08} className="bg-ink">
              <a
                href={card.href}
                {...(card.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                className="group flex h-full flex-col p-8 transition-colors duration-700 hover:bg-ink-3 sm:p-10"
              >
                <span className="inline-flex size-12 items-center justify-center rounded-full border border-gold/30 text-gold transition-colors duration-500 group-hover:border-gold group-hover:bg-gold group-hover:text-ink">
                  {card.icon}
                </span>
                <span className="eyebrow mt-8 text-[0.62rem] [:lang(ar)_&]:text-xs">{card.label}</span>
                <span className="mt-3 text-lg leading-relaxed text-ivory">{card.value}</span>
                <span className="mt-auto inline-flex items-center gap-2 pt-8 text-sm text-gold-light/90">
                  {card.action}
                  <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 rtl:-scale-x-100" aria-hidden="true" />
                </span>
              </a>
            </Reveal>
          ))}
        </ul>
      </section>

      <section className="border-y border-line/60 bg-ink-2 py-24 sm:py-32">
        <div className="shell grid gap-16 lg:grid-cols-12">
          <Reveal className="lg:col-span-6">
            <Eyebrow>{t.contact.formEyebrow}</Eyebrow>
            <h2 className="display mt-8 text-5xl text-ivory sm:text-6xl">{t.contact.formTitle}</h2>
            <div className="mt-12">
              <ContactForm whatsapp={settings.whatsapp} />
            </div>
          </Reveal>

          <Reveal delay={0.1} className="lg:col-span-5 lg:col-start-8">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
              <h2 className="eyebrow">{t.contact.hours}</h2>
              <OpenStatus hours={settings.openingHours} />
            </div>
            <HoursTable rows={hoursRows(locale, t, settings)} className="mt-2" />
            <p className="mt-3 text-xs text-mist">{t.hours.timezoneNote}</p>
          </Reveal>
        </div>
      </section>

      <section aria-label={t.contact.address} className="relative">
        <StoreMap locale={locale} t={t} settings={settings} className="h-[60svh] min-h-[26rem] border-x-0" />
        <div className="shell relative -mt-24 pb-24 sm:-mt-28">
          <div className="relative max-w-xl border border-gold/25 bg-ink/95 p-8 backdrop-blur sm:p-10">
            <p className="eyebrow">{t.contact.address}</p>
            <p className="mt-4 text-xl leading-relaxed text-ivory">{address}</p>
            <div className="mt-8 flex flex-wrap gap-4">
              <a href={directionsHref()} target="_blank" rel="noopener noreferrer" className="btn btn-gold">
                <Navigation className="size-4" aria-hidden="true" />
                {t.contact.directions}
              </a>
              <a href={settings.googleMapsUrl} target="_blank" rel="noopener noreferrer" className="btn btn-outline">
                {t.contact.openInMaps}
              </a>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
