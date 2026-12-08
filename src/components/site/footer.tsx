import { cacheLife } from "next/cache";
import Link from "next/link";
import { ArrowUp, MapPin, Phone } from "lucide-react";
import { GemMark, Logo } from "@/components/brand/logo";
import { BrandIcon, SOCIAL_LABELS, WhatsAppIcon } from "@/components/icons/brand-icons";
import { pick, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";
import { socialHref, telHref, whatsappHref } from "@/lib/business";
import { formatTime, groupHours, weekdayName } from "@/lib/hours";
import { SOCIAL_NETWORKS, type SiteSettingsDTO } from "@/lib/types";

async function CopyrightYear() {
  "use cache";
  cacheLife("days");
  return <>{new Date().getFullYear()}</>;
}

export function Footer({
  locale,
  t,
  settings,
  showCredits,
}: {
  locale: Locale;
  t: Dictionary;
  settings: SiteSettingsDTO;
  showCredits: boolean;
}) {
  const base = `/${locale}`;
  const links = [
    { href: base, label: t.nav.home },
    { href: `${base}/collections`, label: t.nav.collections },
    { href: `${base}/gallery`, label: t.nav.gallery },
    { href: `${base}/about`, label: t.nav.about },
    { href: `${base}/contact`, label: t.nav.contact },
  ];
  const socials = SOCIAL_NETWORKS.filter((n) => settings.socialLinks[n]);
  const address = pick(locale, settings.addressAr, settings.addressEn);

  return (
    <footer className="relative mt-auto overflow-hidden border-t border-line bg-ink-2">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-gold/50 to-transparent" />
      <GemMark
        className="pointer-events-none absolute -bottom-24 size-[28rem] text-gold/[0.035] ltr:-right-24 rtl:-left-24"
        strokeWidth={0.4}
      />

      <div className="shell relative py-20 lg:py-24">
        <div className="flex flex-col gap-10 border-b border-line pb-14 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <Logo locale={locale} size="lg" />
            <p className="display mt-8 max-w-md text-3xl text-ivory/90 sm:text-4xl">{t.brand.slogan}</p>
          </div>
          <a
            href={whatsappHref(settings.whatsapp, t.contact.defaultWhatsappMessage)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-outline self-start lg:self-auto"
          >
            <WhatsAppIcon size={16} />
            {t.contact.whatsappCta}
          </a>
        </div>

        <div className="grid gap-12 pt-14 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <h2 className="eyebrow">{t.footer.explore}</h2>
            <ul className="mt-6 space-y-3">
              {links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="text-ivory/75 transition-colors duration-500 hover:text-gold-light">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="eyebrow">{t.footer.contact}</h2>
            <ul className="mt-6 space-y-4 text-ivory/75">
              <li>
                <a href={telHref(settings.phone)} className="inline-flex items-center gap-3 transition-colors hover:text-gold-light">
                  <Phone className="size-4 shrink-0 text-gold" aria-hidden="true" />
                  <span dir="ltr">{settings.phone}</span>
                </a>
              </li>
              <li>
                <a
                  href={whatsappHref(settings.whatsapp)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-3 transition-colors hover:text-gold-light"
                >
                  <WhatsAppIcon size={16} className="shrink-0 text-gold" />
                  {t.contact.whatsapp}
                </a>
              </li>
              {address && (
                <li>
                  <a
                    href={settings.googleMapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-start gap-3 leading-relaxed transition-colors hover:text-gold-light"
                  >
                    <MapPin className="mt-1 size-4 shrink-0 text-gold" aria-hidden="true" />
                    <span>{address}</span>
                  </a>
                </li>
              )}
            </ul>
          </div>

          <div>
            <h2 className="eyebrow">{t.footer.hours}</h2>
            <dl className="mt-6 space-y-3 text-sm">
              {groupHours(settings.openingHours).map((group) => (
                <div key={group.days.join("-")} className="flex flex-col gap-0.5">
                  <dt className="text-ivory/60">
                    {group.days.length > 1
                      ? `${weekdayName(locale, group.days[0])} – ${weekdayName(locale, group.days[group.days.length - 1])}`
                      : weekdayName(locale, group.days[0])}
                  </dt>
                  <dd className="text-ivory/90">
                    {group.hour.closed ? (
                      t.hours.closed
                    ) : (
                      <span>
                        {formatTime(locale, group.hour.open)} – {formatTime(locale, group.hour.close)}
                      </span>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-xs text-mist">{t.hours.timezoneNote}</p>
          </div>

          <div>
            <h2 className="eyebrow">{socials.length > 0 ? t.footer.follow : t.brand.location}</h2>
            {socials.length > 0 ? (
              <ul className="mt-6 flex flex-wrap gap-3">
                {socials.map((network) => (
                  <li key={network}>
                    <a
                      href={socialHref(network, settings.socialLinks[network] ?? "")}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={SOCIAL_LABELS[network]}
                      className="inline-flex size-11 items-center justify-center rounded-full border border-gold/25 text-ivory/80 transition-colors duration-500 hover:border-gold hover:text-gold-light"
                    >
                      <BrandIcon name={network} size={16} />
                    </a>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-6 leading-relaxed text-ivory/75">
                {locale === "ar" ? settings.addressAr : settings.addressEn}
              </p>
            )}
          </div>
        </div>

        {settings.showSampleNotice && (
          <p className="mt-14 max-w-3xl text-xs leading-relaxed text-mist/80">{t.footer.sampleNotice}</p>
        )}

        <div className="mt-10 flex flex-col gap-6 border-t border-line pt-8 text-xs text-mist sm:flex-row sm:items-center sm:justify-between">
          <p>
            © <CopyrightYear /> {t.brand.name}. {t.footer.rights}
            <span className="mx-2 text-line">|</span>
            <span lang={locale === "ar" ? "en" : "ar"}>{t.brand.nameAlt}</span>
            <span className="mx-2 text-line">|</span>
            <span lang="en" dir="ltr">Made by Aubai</span>
          </p>
          <div className="flex items-center gap-6">
            {showCredits && (
              <Link href={`${base}/credits`} className="transition-colors hover:text-gold-light">
                {t.footer.credits}
              </Link>
            )}
            <a href="#top" className="inline-flex items-center gap-2 transition-colors hover:text-gold-light">
              {t.footer.backToTop}
              <ArrowUp className="size-3.5" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
