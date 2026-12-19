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
import { BaghdadClock, OpenStatus } from "./open-status";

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
 * The Google map in a pointed arch with a gold mihrab outline. The map sits on a plum ground carrying
 * the house's emblem and is blended onto it (screen), so while the frame loads — or if the map cannot
 * load — the niche still reads as designed. A caption plate (pointer-transparent) names the place.
 * Always dark, in both themes (like a photograph).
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
    <ArchFrame
      className={cn("store-map", className)}
      gap={14}
      delay={delay}
      amount={0.2}
      windowClassName="store-map-window"
      outlineClassName="store-map-outline"
      overlay={
        <div className="store-map-plate">
          <span className="store-map-plate-mark" aria-hidden="true">
            <BrandMark />
          </span>
          <span className="min-w-0">
            <span className="block font-display text-base leading-tight text-pearl sm:text-lg [:lang(ar)_&]:text-lg sm:[:lang(ar)_&]:text-xl">{t.brand.name}</span>
            <span className="mt-0.5 block text-xs text-pearl/60 [:lang(ar)_&]:text-sm">{t.brand.location}</span>
          </span>
        </div>
      }
    >
      <div className="store-map-canvas">
        <div className="store-map-ground" aria-hidden="true">
          <span className="store-map-emblem">
            <BrandMark />
          </span>
        </div>
        <iframe
          title={t.contact.mapTitle}
          src={mapEmbedSrc(settings.mapEmbedUrl, locale)}
          className="store-map-iframe"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
        />
        <div className="store-map-tint" aria-hidden="true" />
      </div>
    </ArchFrame>
  );
}

/** Address and phone, with their labels. */
export function StoreDetails({ locale, t, settings, className }: { locale: Locale; t: Dictionary; settings: SiteSettingsDTO; className?: string }) {
  const address = pick(locale, settings.addressAr, settings.addressEn);
  return (
    <dl className={cn("grid gap-x-10 gap-y-8 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]", className)}>
      <div>
        <dt className="visit-label">{t.contact.address}</dt>
        <dd className="mt-2.5">
          <p className="text-lg leading-snug text-ivory sm:text-xl [:lang(ar)_&]:leading-relaxed">{address}</p>
          <a href={settings.googleMapsUrl} target="_blank" rel="noopener noreferrer" className="link-line mt-2 text-sm text-gold-light hover:text-gold">
            {t.contact.openInMaps}
          </a>
        </dd>
      </div>
      <div>
        <dt className="visit-label">{t.contact.phone}</dt>
        <dd className="mt-2.5">
          <a
            href={telHref(settings.phone)}
            className="visit-phone -my-1 inline-block py-1 text-lg tabular-nums text-ivory transition-colors hover:text-gold-light sm:text-xl"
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
  headingLevel = "h2",
}: {
  locale: Locale;
  t: Dictionary;
  settings: SiteSettingsDTO;
  headingLevel?: "h2" | "h1";
  /** Kept for call-site compatibility; sections are not numbered. */
  index?: string | number;
}) {
  return (
    <section aria-labelledby="visit-title" className="visit relative isolate overflow-clip border-t border-line/50 bg-ink-2 py-24 sm:py-32 lg:py-40">
      <div aria-hidden="true" className="visit-aura" />
      <div className="shell relative grid gap-x-12 gap-y-14 lg:grid-cols-12 lg:grid-rows-[auto_1fr] xl:gap-x-16">
        <div className="lg:col-span-6 lg:row-start-1 xl:col-span-5">
          <Eyebrow>{t.home.visitEyebrow}</Eyebrow>
          <SplitReveal
            as={headingLevel}
            id="visit-title"
            text={t.home.visitTitle}
            className="display mt-6 text-[2.75rem] text-ivory sm:text-6xl lg:text-7xl xl:text-[5.25rem] [:lang(ar)_&]:text-5xl sm:[:lang(ar)_&]:text-6xl lg:[:lang(ar)_&]:text-7xl"
          />
          <p className="mt-7 max-w-md leading-[1.75] text-mist sm:text-lg [:lang(ar)_&]:text-lg [:lang(ar)_&]:leading-[1.9]">{t.home.visitText}</p>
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
