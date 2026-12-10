import { MapPin, Navigation, Phone } from "lucide-react";
import { WhatsAppIcon } from "@/components/icons/brand-icons";
import { Eyebrow } from "@/components/ui/typography";
import { Reveal } from "@/components/ui/reveal";
import { pick, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";
import { directionsHref, mapEmbedSrc, telHref, whatsappHref } from "@/lib/business";
import { formatTime, sortedHours, weekdayName } from "@/lib/hours";
import type { SiteSettingsDTO } from "@/lib/types";
import { cn } from "@/lib/utils";
import { HoursTable, type HoursRow } from "./hours-table";
import { OpenStatus } from "./open-status";

export function hoursRows(locale: Locale, t: Dictionary, settings: SiteSettingsDTO): HoursRow[] {
  return sortedHours(settings.openingHours).map((h) => ({
    day: h.day,
    label: weekdayName(locale, h.day),
    value: h.closed ? t.hours.closed : `${formatTime(locale, h.open)} – ${formatTime(locale, h.close)}`,
    closed: h.closed,
  }));
}

export function StoreMap({ locale, t, settings, className }: { locale: Locale; t: Dictionary; settings: SiteSettingsDTO; className?: string }) {
  return (
    <div className={cn("frame relative border border-gold/20", className)}>
      <iframe
        title={t.contact.mapTitle}
        src={mapEmbedSrc(settings.mapEmbedUrl, locale)}
        className="absolute inset-0 size-full [filter:grayscale(0.7)_invert(0.9)_hue-rotate(180deg)_contrast(0.9)_brightness(0.9)]"
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        allowFullScreen
      />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gold/[0.06] mix-blend-color" />
    </div>
  );
}

/** Final chapter — visit the store. */
export function VisitStore({
  locale,
  t,
  settings,
  headingLevel = "h2",
  index = 6,
}: {
  locale: Locale;
  t: Dictionary;
  settings: SiteSettingsDTO;
  headingLevel?: "h2" | "h1";
  index?: string | number;
}) {
  const Heading = headingLevel;
  const address = pick(locale, settings.addressAr, settings.addressEn);

  return (
    <section aria-labelledby="visit-title" className="vitrine relative overflow-hidden border-t border-line/50 bg-ink-2 py-24 sm:py-32">
      <div className="shell relative grid gap-14 lg:grid-cols-12 lg:gap-12">
        <Reveal className="lg:col-span-5">
          <Eyebrow index={index}>{t.home.visitEyebrow}</Eyebrow>
          <Heading id="visit-title" className="display mt-6 text-4xl text-ivory sm:text-5xl lg:text-6xl">
            {t.home.visitTitle}
          </Heading>
          <p className="mt-6 leading-[1.75] text-mist [:lang(ar)_&]:text-lg [:lang(ar)_&]:leading-[1.9]">{t.home.visitText}</p>

          <dl className="mt-12 space-y-7">
            <div className="flex gap-5">
              <dt className="mt-1 shrink-0">
                <MapPin className="size-5 text-gold" aria-hidden="true" />
                <span className="sr-only">{t.contact.address}</span>
              </dt>
              <dd>
                <p className="text-lg leading-relaxed text-ivory">{address}</p>
                <a
                  href={settings.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="-mb-2 inline-block py-2 text-sm text-gold-light transition-colors hover:text-gold"
                >
                  {t.contact.openInMaps}
                </a>
              </dd>
            </div>
            <div className="flex gap-5">
              <dt className="mt-1 shrink-0">
                <Phone className="size-5 text-gold" aria-hidden="true" />
                <span className="sr-only">{t.contact.phone}</span>
              </dt>
              <dd>
                <a href={telHref(settings.phone)} className="-my-2 inline-block py-2 text-lg text-ivory transition-colors hover:text-gold-light" dir="ltr">
                  {settings.phone}
                </a>
              </dd>
            </div>
            <div className="flex gap-5">
              <dt className="mt-1 shrink-0">
                <WhatsAppIcon size={20} className="text-gold" />
                <span className="sr-only">{t.contact.whatsapp}</span>
              </dt>
              <dd>
                <a
                  href={whatsappHref(settings.whatsapp, t.contact.defaultWhatsappMessage)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="-my-2 inline-block py-2 text-lg text-ivory transition-colors hover:text-gold-light"
                >
                  {t.contact.whatsappCta}
                </a>
              </dd>
            </div>
          </dl>

          <div className="mt-12">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-4">
              <h3 className="eyebrow">{t.contact.hours}</h3>
              <OpenStatus hours={settings.openingHours} />
            </div>
            <HoursTable rows={hoursRows(locale, t, settings)} className="mt-2" />
            <p className="mt-3 text-xs text-mist">{t.hours.timezoneNote}</p>
          </div>

          <div className="mt-12 flex flex-wrap gap-3">
            <a href={directionsHref()} target="_blank" rel="noopener noreferrer" className="btn btn-gold">
              <Navigation className="size-4" aria-hidden="true" />
              {t.contact.directions}
            </a>
            <a href={telHref(settings.phone)} className="btn btn-outline">
              <Phone className="size-4" aria-hidden="true" />
              {t.contact.callCta}
            </a>
          </div>
        </Reveal>

        <Reveal delay={0.12} className="lg:col-span-7">
          <StoreMap locale={locale} t={t} settings={settings} className="h-[26rem] sm:h-[34rem] lg:h-full lg:min-h-[40rem]" />
        </Reveal>
      </div>
    </section>
  );
}
