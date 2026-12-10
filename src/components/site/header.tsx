"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Phone, X } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { WhatsAppIcon } from "@/components/icons/brand-icons";
import { LanguageToggle } from "@/components/site/language-toggle";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { useI18n } from "@/components/providers";
import { LOCALE_COOKIE, otherLocale } from "@/i18n/config";
import { cn } from "@/lib/utils";

type HeaderProps = {
  whatsappHref: string;
  phone: string;
  phoneHref: string;
};

export function Header({ whatsappHref, phone, phoneHref }: HeaderProps) {
  const { locale, t } = useI18n();
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [overHero, setOverHero] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 48);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const hero = document.querySelector("[data-hero]");
    if (!hero) {
      setOverHero(false);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => setOverHero(entry.isIntersecting && entry.intersectionRatio > 0.2),
      { threshold: [0, 0.2, 0.5, 1] },
    );
    io.observe(hero);
    return () => io.disconnect();
  }, [pathname]);

  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    if (menuOpen) setMenuOpen(false);
  }

  /** Transparent header over the always-dark hero needs pearl text even in light mode. */
  const onDarkField = overHero && !scrolled && !menuOpen;

  const base = `/${locale}`;
  const links = [
    { href: base, label: t.nav.home },
    { href: `${base}/collections`, label: t.nav.collections },
    { href: `${base}/gallery`, label: t.nav.gallery },
    { href: `${base}/about`, label: t.nav.about },
    { href: `${base}/contact`, label: t.nav.contact },
  ];
  const isActive = (href: string) => (href === base ? pathname === base : pathname === href || pathname.startsWith(`${href}/`));

  const target = otherLocale(locale);
  const switchHref = `/${target}${pathname.slice(locale.length + 1)}`;
  const rememberLocale = () => {
    document.cookie = `${LOCALE_COOKIE}=${target}; path=/; max-age=31536000; samesite=lax`;
  };

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50">
        <div
          className={cn(
            "border-b transition-[background-color,border-color,backdrop-filter] duration-500",
            scrolled || menuOpen
              ? "border-line/50 bg-ink/55 backdrop-blur-xl supports-[backdrop-filter]:bg-ink/40"
              : "border-transparent bg-transparent",
          )}
        >
          <nav
            aria-label={t.nav.primary}
            className={cn(
              "shell relative flex items-center justify-between transition-[height] duration-500",
              scrolled ? "h-14" : "h-16 lg:h-[4.5rem]",
            )}
          >
            <Link href={base} className="relative z-10 shrink-0" aria-label={t.brand.name}>
              <Logo locale={locale} size="md" markOnly />
            </Link>

            <ul className="absolute inset-x-0 top-1/2 z-0 hidden -translate-y-1/2 items-center justify-center gap-1 lg:flex xl:gap-2">
              {links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={isActive(link.href) ? "page" : undefined}
                    className={cn(
                      "group relative inline-flex min-h-11 items-center px-3 py-2 text-[0.72rem] font-medium tracking-[0.14em] uppercase transition-colors duration-500 xl:px-4 [:lang(ar)_&]:text-[0.95rem] [:lang(ar)_&]:tracking-normal",
                      isActive(link.href)
                        ? "text-gold"
                        : onDarkField
                          ? "text-[#F7F3EB]/75 hover:text-[#F7F3EB]"
                          : "text-ivory/70 hover:text-ivory",
                    )}
                  >
                    {link.label}
                    <span
                      aria-hidden="true"
                      className={cn(
                        "absolute inset-x-3 -bottom-0.5 mx-auto h-px bg-gold transition-all duration-500",
                        isActive(link.href) ? "w-[calc(100%-1.5rem)] opacity-100" : "w-0 opacity-0 group-hover:w-[calc(100%-1.5rem)] group-hover:opacity-100",
                      )}
                    />
                  </Link>
                </li>
              ))}
            </ul>

            <div
              className={cn(
                "relative z-10 flex items-center gap-1 sm:gap-2",
                onDarkField && "text-[#F7F3EB] [&_button]:text-[#F7F3EB] [&_a]:text-gold",
              )}
            >
              <ThemeToggle
                className={onDarkField ? "text-[#F7F3EB] hover:text-gold" : undefined}
              />
              <LanguageToggle
                locale={locale}
                switchHref={switchHref}
                onSwitch={rememberLocale}
                label={t.nav.switchLanguageLabel}
              />
              <button
                ref={menuButtonRef}
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                aria-expanded={menuOpen}
                aria-controls="mobile-menu"
                aria-label={menuOpen ? t.nav.closeMenu : t.nav.openMenu}
                className="inline-flex size-10 items-center justify-center lg:hidden"
              >
                <span aria-hidden="true" className="relative block h-3 w-6">
                  <span
                    className={cn(
                      "absolute inset-x-0 top-0 h-px bg-current transition-transform duration-500",
                      menuOpen && "translate-y-1.5 rotate-45",
                    )}
                  />
                  <span
                    className={cn(
                      "absolute inset-x-0 bottom-0 h-px bg-current transition-transform duration-500",
                      menuOpen && "-translate-y-[5px] -rotate-45",
                    )}
                  />
                </span>
              </button>
            </div>
          </nav>
        </div>
      </header>

      <MobileMenu
        open={menuOpen}
        onClose={() => {
          setMenuOpen(false);
          menuButtonRef.current?.focus();
        }}
        links={links}
        isActive={isActive}
        whatsappHref={whatsappHref}
        phone={phone}
        phoneHref={phoneHref}
      />
    </>
  );
}

function MobileMenu({
  open,
  onClose,
  links,
  isActive,
  whatsappHref,
  phone,
  phoneHref,
}: {
  open: boolean;
  onClose: () => void;
  links: { href: string; label: string }[];
  isActive: (href: string) => boolean;
  whatsappHref: string;
  phone: string;
  phoneHref: string;
}) {
  const { t } = useI18n();
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.querySelector<HTMLElement>("a, button")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab" && panelRef.current) {
        const focusable = panelRef.current.querySelectorAll<HTMLElement>("a, button");
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          id="mobile-menu"
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label={t.nav.menu}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35 }}
          className="fixed inset-0 z-40 flex flex-col bg-ink pt-[4.75rem] lg:hidden"
        >
          <nav className="shell relative flex flex-1 flex-col justify-center py-6">
            <ul className="divide-y divide-line/70 border-y border-line/70">
              {links.map((link, i) => {
                const active = isActive(link.href);
                return (
                  <motion.li
                    key={link.href}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.04 + i * 0.04, duration: 0.45 }}
                  >
                    <Link
                      href={link.href}
                      onClick={onClose}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "group flex min-h-16 items-center gap-5 py-4 transition-colors duration-300 xs:min-h-[4.25rem] xs:gap-6",
                        active ? "text-gold" : "text-ivory hover:text-gold",
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn(
                          "inline-flex w-8 shrink-0 items-center justify-center font-display text-xl tabular-nums leading-none xs:w-10 xs:text-2xl",
                          active ? "text-gold" : "text-gold/55 group-hover:text-gold",
                        )}
                      >
                        {i + 1}
                      </span>
                      <span className="font-display text-[2rem] font-light leading-none tracking-tight xs:text-[2.5rem] [:lang(ar)_&]:text-[1.75rem] [:lang(ar)_&]:leading-snug xs:[:lang(ar)_&]:text-[2.15rem]">
                        {link.label}
                      </span>
                      {active && (
                        <span aria-hidden="true" className="ms-auto hidden h-px w-8 bg-gold xs:block" />
                      )}
                    </Link>
                  </motion.li>
                );
              })}
            </ul>
          </nav>

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.25 }}
            className="shell relative space-y-4 border-t border-line pb-[max(env(safe-area-inset-bottom),1.25rem)] pt-5"
          >
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
              <a href={phoneHref} className="inline-flex min-h-11 items-center gap-2.5 text-sm text-ivory/90">
                <Phone className="size-4 shrink-0 text-gold" aria-hidden="true" />
                <span dir="ltr">{phone}</span>
              </a>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-11 items-center gap-2.5 text-sm text-ivory/90"
              >
                <WhatsAppIcon size={16} className="shrink-0 text-gold" />
                {t.contact.whatsapp}
              </a>
            </div>
            <p className="text-[0.65rem] tracking-[0.16em] text-mist uppercase [:lang(ar)_&]:text-xs [:lang(ar)_&]:tracking-normal">
              {t.brand.location}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="sr-only focus-visible:not-sr-only focus-visible:inline-flex focus-visible:h-11 focus-visible:items-center focus-visible:gap-2 focus-visible:text-sm"
            >
              <X className="size-4" aria-hidden="true" /> {t.nav.closeMenu}
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
