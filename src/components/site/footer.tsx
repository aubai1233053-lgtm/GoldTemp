import { cacheLife } from "next/cache";
import Link from "next/link";
import { ArrowUp, Phone } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { BrandIcon, SOCIAL_LABELS, WhatsAppIcon } from "@/components/icons/brand-icons";
import { Magnetic } from "@/components/motion/magnetic";
import { ChromeBackToTop } from "@/components/site/chrome-back-to-top";
import { ChromeFooterFrame } from "@/components/site/chrome-footer-frame";
import { ChromeWordmark } from "@/components/site/chrome-wordmark";
import { Emphasis, Eyebrow } from "@/components/ui/typography";
import { pick, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";
import { socialHref, telHref, whatsappHref } from "@/lib/business";
import { SOCIAL_NETWORKS, type SiteSettingsDTO } from "@/lib/types";

async function CopyrightYear() {
  "use cache";
  cacheLife("days");
  return <>{new Date().getFullYear()}</>;
}

/**
 * The finale: an invitation to get in touch (WhatsApp, phone), the site's links and the address,
 * then the house's name as a huge wordmark filled with molten gold, and the small print. Pages that
 * already end on their own contact calls to action (home, about, contact) get the compact finale
 * without the invitation (ChromeFooterFrame).
 */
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
  const chat = whatsappHref(settings.whatsapp, t.contact.defaultWhatsappMessage);

  return (
    <ChromeFooterFrame>
      <div aria-hidden="true" className="chrome-footer__glow pointer-events-none absolute inset-x-0 top-0 -z-10 h-[38rem]" />

      <div className="chrome-footer__head shell">
        <div className="chrome-footer__grid">
          {/* Invitation */}
          <div className="chrome-footer__invite">
            <Eyebrow>{t.footer.contact}</Eyebrow>
            <p className="display mt-6 max-w-[15ch] text-[2.5rem] text-ivory sm:text-[3.5rem] lg:text-[4.25rem] [:lang(ar)_&]:max-w-[13ch]">
              <Emphasis text={t.contact.title} />
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-3 sm:gap-4">
              <Magnetic strength={0.32} className="chrome-footer__cta inline-flex">
                <a href={chat} target="_blank" rel="noopener noreferrer" className="btn btn-gold">
                  <WhatsAppIcon size={18} className="shrink-0" />
                  {t.contact.whatsappCta}
                </a>
              </Magnetic>
              <a href={telHref(settings.phone)} className="btn btn-outline" aria-label={`${t.contact.callCta}: ${settings.phone}`}>
                <Phone className="size-4 shrink-0 text-gold" aria-hidden="true" />
                <span dir="ltr">{settings.phone}</span>
              </a>
            </div>
          </div>

          {/* Explore */}
          <nav id="site-links" aria-label={t.footer.explore} className="chrome-footer__explore">
            <p className="chrome-footer__label">{t.footer.explore}</p>
            <ul className="chrome-footer__links mt-4">
              {links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className="chrome-footer__link">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Visit and follow */}
          <div className="chrome-footer__visit">
            <div>
              <p className="chrome-footer__label">{t.contact.address}</p>
              <div className="mt-5 flex items-start gap-4">
                <Link href={base} aria-label={t.brand.name} className="chrome-logo shrink-0">
                  <span className="chrome-mark">
                    <Logo locale={locale} size="sm" markOnly />
                  </span>
                </Link>
                <div className="min-w-0 text-[0.9375rem] leading-relaxed">
                  <p className="text-ivory">{t.brand.location}</p>
                  {address ? <p className="mt-1 text-mist">{address}</p> : null}
                </div>
              </div>
            </div>
            <div>
              <p className="chrome-footer__label">{t.footer.follow}</p>
              <div className="-ms-2.5 mt-3 flex flex-wrap items-center gap-1">
                <a
                  href={chat}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="chrome-footer__icon"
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
                    className="chrome-footer__icon"
                  >
                    <BrandIcon name={network} size={16} />
                  </a>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* The house's name, poured in gold. */}
      <div className="shell mt-16 sm:mt-20 lg:mt-24">
        <ChromeWordmark locale={locale} />
      </div>

      <div className="shell">
        <div className="chrome-footer__base flex flex-col gap-2 pt-5 pb-[max(env(safe-area-inset-bottom),1.5rem)] text-xs text-mist sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-x-8">
          <p className="py-2">
            © <CopyrightYear /> {t.brand.name}. {t.footer.rights}
          </p>
          <p className="py-2">
            <bdi>{t.footer.madeBy}</bdi>
          </p>
          <div className="-my-1 flex items-center gap-6 sm:gap-5">
            {showCredits && (
              <Link href={`${base}/credits`} className="chrome-footer__small">
                {t.footer.credits}
              </Link>
            )}
            <ChromeBackToTop className="chrome-footer__small chrome-footer__top">
              {t.footer.backToTop}
              <span aria-hidden="true" className="chrome-footer__top-icon">
                <ArrowUp className="size-3.5" />
              </span>
            </ChromeBackToTop>
          </div>
        </div>
      </div>
    </ChromeFooterFrame>
  );
}
