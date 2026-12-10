import { cacheLife } from "next/cache";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { BrandIcon, SOCIAL_LABELS, WhatsAppIcon } from "@/components/icons/brand-icons";
import { pick, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";
import { socialHref, telHref, whatsappHref } from "@/lib/business";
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
    { href: `${base}/collections`, label: t.nav.collections },
    { href: `${base}/gallery`, label: t.nav.gallery },
    { href: `${base}/about`, label: t.nav.about },
    { href: `${base}/contact`, label: t.nav.contact },
  ];
  const socials = SOCIAL_NETWORKS.filter((n) => settings.socialLinks[n]);
  const address = pick(locale, settings.addressAr, settings.addressEn);

  return (
    <footer className="mt-auto border-t border-line bg-ink-2">
      <div className="shell py-10 sm:py-12">
        <div className="flex flex-col gap-8 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <Link href={base} aria-label={t.brand.name} className="shrink-0">
              <Logo locale={locale} size="sm" markOnly />
            </Link>
            <div className="min-w-0">
              <p className="text-sm text-ivory/90">{t.brand.location}</p>
              {address ? <p className="mt-0.5 truncate text-xs text-mist">{address}</p> : null}
            </div>
          </div>

          <nav aria-label={t.footer.explore}>
            <ul className="-my-2 flex flex-wrap gap-x-6 sm:gap-x-5">
              {links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="inline-flex min-h-11 items-center text-sm text-ivory/70 transition-colors hover:text-gold"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href={telHref(settings.phone)}
              className="inline-flex min-h-11 items-center text-sm text-ivory/80 transition-colors hover:text-gold"
              dir="ltr"
            >
              {settings.phone}
            </a>
            <a
              href={whatsappHref(settings.whatsapp, t.contact.defaultWhatsappMessage)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex size-10 items-center justify-center text-gold transition-colors hover:text-gold-light"
              aria-label={t.nav.whatsapp}
            >
              <WhatsAppIcon size={18} />
            </a>
            {socials.map((network) => (
              <a
                key={network}
                href={socialHref(network, settings.socialLinks[network] ?? "")}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={SOCIAL_LABELS[network]}
                className="inline-flex size-10 items-center justify-center text-ivory/70 transition-colors hover:text-gold"
              >
                <BrandIcon name={network} size={15} />
              </a>
            ))}
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-3 border-t border-line/70 pt-6 text-xs text-mist sm:flex-row sm:items-center sm:justify-between">
          <p>
            © <CopyrightYear /> {t.brand.name}. {t.footer.rights}
          </p>
          <p><bdi>{t.footer.madeBy}</bdi></p>
          <div className="-my-3 flex items-center gap-6 sm:gap-5">
            {showCredits && (
              <Link href={`${base}/credits`} className="inline-flex min-h-11 items-center transition-colors hover:text-gold">
                {t.footer.credits}
              </Link>
            )}
            <a href="#top" className="inline-flex min-h-11 items-center transition-colors hover:text-gold">
              {t.footer.backToTop}
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
