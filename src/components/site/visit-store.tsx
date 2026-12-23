import type { ReactNode } from "react";
import { Navigation, Phone } from "lucide-react";
import { BrandMark } from "@/components/brand/logo";
import { WhatsAppIcon } from "@/components/icons/brand-icons";
import { ArchFrame } from "@/components/motion/arch";
import { Magnetic } from "@/components/motion/magnetic";
import { SplitReveal } from "@/components/motion/split-reveal";
import { Reveal } from "@/components/ui/reveal";
import { Eyebrow } from "@/components/ui/typography";
import { pick, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";
import { directionsHref, mapEmbedSrc, telHref, whatsappHref } from "@/lib/business";
import { formatTime, sortedHours, weekdayName } from "@/lib/hours";
import type { SiteSettingsDTO } from "@/lib/types";
import { cn } from "@/lib/utils";
import { HoursTable, type HoursRow } from "./hours-table";
import { BaghdadClock, OpenStatus, StoreMapFrame } from "./open-status";

export function hoursRows(locale: Locale, t: Dictionary, settings: SiteSettingsDTO): HoursRow[] {
  return sortedHours(settings.openingHours).map((h) => ({
    day: h.day,
    label: weekdayName(locale, h.day),
    value: h.closed ? t.hours.closed : `${formatTime(locale, h.open)} – ${formatTime(locale, h.close)}`,
    closed: h.closed,
    open: h.open,
    close: h.close,
  }));
}

/**
 * The Google map in a pointed arch with a gold mihrab outline, and a caption plaque at its threshold.
 * The map is blended onto a ground carrying the house's emblem (screen on plum in the dark theme,
 * multiply on parchment in the light theme), so while the frame loads — or if it cannot load — the
 * niche still reads as designed; once the map arrives the emblem fades and the map pours in. The
 * frame is lifted so Google's place card sits above the arch, and nothing covers its controls or
 * attribution at the bottom.
 */
export function StoreMap({
  locale,
  t,
  settings,
  className,
  delay = 0,
}: {
  locale: Locale;
  t: Dictionary;
  settings: SiteSettingsDTO;
  className?: string;
  delay?: number;
}) {
  return (
    <figure className={cn("store-map-figure", className)}>
      <ArchFrame
        className="store-map"
        gap={14}
        delay={delay}
        amount={0.2}
        windowClassName="store-map-window"
        outlineClassName="store-map-outline"
      >
        <div className="store-map-canvas">
          <div className="store-map-ground" aria-hidden="true">
            <span className="store-map-emblem">
              <BrandMark />
            </span>
          </div>
          <StoreMapFrame title={t.contact.mapTitle} src={mapEmbedSrc(settings.mapEmbedUrl, locale)} className="store-map-iframe" />
          <div className="store-map-tint" aria-hidden="true" />
        </div>
      </ArchFrame>
      <figcaption className="store-map-caption">
        <span className="store-map-caption-mark" aria-hidden="true">
          <BrandMark />
        </span>
        <span className="min-w-0 text-start">
          <span className="block font-display text-base leading-tight text-ivory sm:text-lg [:lang(ar)_&]:text-lg [:lang(ar)_&]:leading-snug sm:[:lang(ar)_&]:text-xl">
            {t.brand.name}
          </span>
          <span className="mt-1 block text-xs text-mist [:lang(ar)_&]:text-sm">{t.brand.location}</span>
        </span>
      </figcaption>
    </figure>
  );
}

/** Address and phone, with their labels. */
export function StoreDetails({ locale, t, settings, className }: { locale: Locale; t: Dictionary; settings: SiteSettingsDTO; className?: string }) {
  const address = pick(locale, settings.addressAr, settings.addressEn);
  return (
    <dl className={cn("grid gap-x-10 gap-y-8 sm:grid-cols-[minmax(0,1fr)_auto]", className)}>
      <div>
        <dt className="visit-label">{t.contact.address}</dt>
        <dd className="mt-2.5">
          <p className="text-pretty text-lg leading-snug text-ivory sm:text-xl [:lang(ar)_&]:leading-relaxed">{address}</p>
          <a
            href={settings.googleMapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="visit-maps-link link-line text-sm text-gold-light hover:text-gold light:text-gold-dark light:hover:text-ivory"
          >
            {t.contact.openInMaps}
          </a>
        </dd>
      </div>
      <div>
        <dt className="visit-label">{t.contact.phone}</dt>
        <dd className="mt-2.5">
          <a
            href={telHref(settings.phone)}
            className="visit-phone -my-2 inline-block whitespace-nowrap py-2 text-lg tabular-nums text-ivory transition-colors hover:text-gold-light sm:text-xl"
            dir="ltr"
          >
            {settings.phone}
          </a>
        </dd>
      </div>
    </dl>
  );
}

/** Opening hours in Baghdad time: heading, live status, the table and the current time in Baghdad. */
export function StoreHours({
  locale,
  t,
  settings,
  headingLevel = "h3",
  className,
}: {
  locale: Locale;
  t: Dictionary;
  settings: SiteSettingsDTO;
  headingLevel?: "h2" | "h3";
  className?: string;
}) {
  const Heading = headingLevel;
  return (
    <div className={className}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Heading className="eyebrow">{t.contact.hours}</Heading>
        <OpenStatus hours={settings.openingHours} />
      </div>
      <HoursTable rows={hoursRows(locale, t, settings)} className="mt-4" />
      <p className="mt-4 flex items-center gap-2 text-xs text-mist [:lang(ar)_&]:text-sm">
        <span>{t.hours.timezoneNote}</span>
        <BaghdadClock className="tabular-nums text-ivory/70 before:me-2 before:text-gold/60 before:content-['·']" />
      </p>
    </div>
  );
}

/** A large call to action that leans toward the pointer. */
function Cta({ href, external, variant, icon, children }: { href: string; external?: boolean; variant: "gold" | "outline"; icon: ReactNode; children: ReactNode }) {
  return (
    <Magnetic className="visit-cta-wrap" strength={0.28}>
      <a
        href={href}
        {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
        className={cn("btn visit-cta", variant === "gold" ? "btn-gold" : "btn-outline")}
      >
        {icon}
        {children}
      </a>
    </Magnetic>
  );
}

/** Directions, call, WhatsApp. */
export function StoreActions({ t, settings, className, whatsapp = true }: { t: Dictionary; settings: SiteSettingsDTO; className?: string; whatsapp?: boolean }) {
  return (
    <div className={cn("visit-ctas", className)}>
      <Cta href={directionsHref()} external variant="gold" icon={<Navigation className="size-[1.05rem]" aria-hidden="true" />}>
        {t.contact.directions}
      </Cta>
      <Cta href={telHref(settings.phone)} variant="outline" icon={<Phone className="size-[1.05rem]" aria-hidden="true" />}>
        {t.contact.callCta}
      </Cta>
      {whatsapp && (
        <Cta
          href={whatsappHref(settings.whatsapp, t.contact.defaultWhatsappMessage)}
          external
          variant="outline"
          icon={<WhatsAppIcon size={17} />}
        >
          {t.contact.whatsappCta}
        </Cta>
      )}
    </div>
  );
}

/** Final chapter — visit the store. */
export function VisitStore({
  locale,
  t,
  settings,
  showStory = false,
  headingLevel = "h2",
}: {
  locale: Locale;
  t: Dictionary;
  settings: SiteSettingsDTO;
  showStory?: boolean;
  headingLevel?: "h2" | "h1";
  /** Kept for call-site compatibility; sections are not numbered. */
  index?: string | number;
}) {
  return (
    <section aria-labelledby="visit-title" className="visit section-blend relative isolate overflow-clip py-24 sm:py-32 lg:py-40">
      <div aria-hidden="true" className="visit-aura" />
      <div className="shell relative grid gap-x-12 gap-y-14 lg:grid-cols-12 lg:grid-rows-[auto_1fr] xl:gap-x-16">
        <div className="lg:col-span-6 lg:row-start-1 xl:col-span-5">
          <Eyebrow>{showStory ? (locale === "ar" ? settings.storeTitleAr : settings.storeTitleEn) : t.home.visitEyebrow}</Eyebrow>
          <SplitReveal
            as={headingLevel}
            id="visit-title"
            text={t.home.visitTitle}
            className="display mt-6 text-[2.75rem] text-ivory sm:text-6xl lg:text-7xl xl:text-[5.25rem] [:lang(ar)_&]:text-5xl sm:[:lang(ar)_&]:text-6xl lg:[:lang(ar)_&]:text-7xl"
          />
          <p className="mt-7 max-w-md text-balance leading-[1.75] text-mist sm:text-lg [:lang(ar)_&]:text-lg [:lang(ar)_&]:leading-[1.9]">{showStory ? (locale === "ar" ? settings.storeTextAr : settings.storeTextEn) : t.home.visitText}</p>
        </div>

        <div className="lg:col-span-6 lg:col-start-7 lg:row-span-2 lg:row-start-1">
          <div className="lg:sticky lg:top-28">
            <StoreMap locale={locale} t={t} settings={settings} className="visit-map mx-auto w-full" />
          </div>
        </div>

        <Reveal className="lg:col-span-6 lg:row-start-2 xl:col-span-5" y={18}>
          <StoreDetails locale={locale} t={t} settings={settings} />
          <StoreHours locale={locale} t={t} settings={settings} className="mt-14" />
          <StoreActions t={t} settings={settings} className="mt-14" />
        </Reveal>
      </div>
    </section>
  );
}
