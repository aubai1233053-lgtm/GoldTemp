"use client";

import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Phone, X } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { WhatsAppIcon } from "@/components/icons/brand-icons";
import { useI18n } from "@/components/providers";
import { LOCALE_COOKIE, otherLocale } from "@/i18n/config";
import { cn } from "@/lib/utils";

type HeaderProps = {
  announcement: string | null;
  whatsappHref: string;
  phone: string;
  phoneHref: string;
};

export function Header({ announcement, whatsappHref, phone, phoneHref }: HeaderProps) {
  const { locale, t } = useI18n();
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Close the menu whenever the route changes
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    if (menuOpen) setMenuOpen(false);
  }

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

  const hasAnnouncement = Boolean(announcement);

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-50 transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]",
          hasAnnouncement && scrolled && !menuOpen ? "-translate-y-9" : "translate-y-0",
        )}
      >
        {hasAnnouncement && (
          <div className="flex h-9 items-center justify-center border-b border-gold/15 bg-ink px-4">
            <p className="truncate text-center text-[0.68rem] tracking-[0.28em] text-gold-light/90 uppercase [:lang(ar)_&]:text-[0.8rem] [:lang(ar)_&]:tracking-normal">
              <span aria-hidden="true" className="me-3 text-gold/60">◆</span>
              {announcement}
              <span aria-hidden="true" className="ms-3 text-gold/60">◆</span>
            </p>
          </div>
        )}

        <div
          className={cn(
            "border-b transition-[background-color,border-color,backdrop-filter] duration-700",
            scrolled || menuOpen
              ? "border-gold/15 bg-ink/85 backdrop-blur-xl"
              : "border-transparent bg-gradient-to-b from-ink/70 to-transparent",
          )}
        >
          <nav
            aria-label={t.nav.primary}
            className={cn(
              "shell flex items-center justify-between gap-6 transition-[height] duration-700",
              scrolled ? "h-[4.25rem]" : "h-20 lg:h-24",
            )}
          >
            <Link href={base} className="shrink-0" aria-label={t.brand.name}>
              <Logo locale={locale} size="md" />
            </Link>

            <ul className="hidden items-center gap-10 lg:flex">
              {links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={isActive(link.href) ? "page" : undefined}
                    className={cn(
                      "group relative py-2 text-[0.72rem] font-medium tracking-[0.24em] uppercase transition-colors duration-500 [:lang(ar)_&]:text-[0.95rem] [:lang(ar)_&]:tracking-normal",
                      isActive(link.href) ? "text-gold-light" : "text-ivory/80 hover:text-ivory",
                    )}
                  >
                    {link.label}
                    <span
                      aria-hidden="true"
                      className={cn(
                        "absolute inset-x-0 -bottom-0.5 mx-auto h-px bg-gold transition-all duration-700",
                        isActive(link.href) ? "w-full opacity-100" : "w-0 opacity-0 group-hover:w-full group-hover:opacity-100",
                      )}
                    />
                  </Link>
                </li>
              ))}
            </ul>

            <div className="flex items-center gap-2 sm:gap-4">
              <Link
                href={switchHref}
                onClick={rememberLocale}
                hrefLang={target}
                lang={target}
                aria-label={t.nav.switchLanguageLabel}
                className="hidden h-10 items-center border border-gold/25 px-4 text-[0.78rem] text-ivory/85 transition-colors duration-500 hover:border-gold hover:text-gold-light sm:inline-flex"
              >
                {t.nav.switchLanguage}
              </Link>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={t.nav.whatsapp}
                className="inline-flex size-10 items-center justify-center rounded-full border border-gold/25 text-gold transition-colors duration-500 hover:border-gold hover:bg-gold hover:text-ink"
              >
                <WhatsAppIcon size={17} />
              </a>
              <button
                ref={menuButtonRef}
                type="button"
                onClick={() => setMenuOpen((v) => !v)}
                aria-expanded={menuOpen}
                aria-controls="mobile-menu"
                aria-label={menuOpen ? t.nav.closeMenu : t.nav.openMenu}
                className="inline-flex h-10 items-center gap-3 ps-2 text-ivory lg:hidden"
              >
                <span className="hidden text-[0.7rem] tracking-[0.3em] uppercase xs:inline [:lang(ar)_&]:text-sm [:lang(ar)_&]:tracking-normal">
                  {t.nav.menu}
                </span>
                <span aria-hidden="true" className="relative block h-3 w-7">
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
        switchHref={switchHref}
        onSwitch={rememberLocale}
        target={target}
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
  switchHref,
  onSwitch,
  target,
  whatsappHref,
  phone,
  phoneHref,
}: {
  open: boolean;
  onClose: () => void;
  links: { href: string; label: string }[];
  isActive: (href: string) => boolean;
  switchHref: string;
  onSwitch: () => void;
  target: string;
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
          transition={{ duration: 0.5 }}
          className="fixed inset-0 z-40 flex flex-col bg-ink pt-28 lg:hidden"
        >
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(198,161,91,0.10),transparent_60%)]" />
          <nav className="shell relative flex flex-1 flex-col justify-center pb-10">
            <ul className="space-y-1">
              {links.map((link, i) => (
                <motion.li
                  key={link.href}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.08 + i * 0.07, duration: 0.8 }}
                >
                  <Link
                    href={link.href}
                    onClick={onClose}
                    aria-current={isActive(link.href) ? "page" : undefined}
                    className={cn(
                      "flex items-baseline gap-5 py-3 font-display text-4xl font-light transition-colors xs:text-5xl",
                      isActive(link.href) ? "text-gold-light" : "text-ivory hover:text-gold-light",
                    )}
                  >
                    <span className="font-sans text-xs text-gold/70 tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                    {link.label}
                  </Link>
                </motion.li>
              ))}
            </ul>
          </nav>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="shell relative grid grid-cols-2 gap-px border-t border-line pb-[max(env(safe-area-inset-bottom),1.5rem)] pt-6"
          >
            <a href={phoneHref} className="flex items-center gap-3 py-3 text-sm text-ivory/85">
              <Phone className="size-4 text-gold" aria-hidden="true" />
              <span dir="ltr">{phone}</span>
            </a>
            <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 py-3 text-sm text-ivory/85">
              <WhatsAppIcon size={16} className="text-gold" />
              {t.contact.whatsapp}
            </a>
            <Link
              href={switchHref}
              onClick={() => {
                onSwitch();
                onClose();
              }}
              hrefLang={target}
              lang={target}
              className="col-span-2 mt-2 inline-flex h-12 items-center justify-center border border-gold/30 text-sm text-ivory"
            >
              {t.nav.switchLanguage}
            </Link>
            <button
              type="button"
              onClick={onClose}
              className="sr-only focus-visible:not-sr-only focus-visible:col-span-2 focus-visible:mt-2 focus-visible:inline-flex focus-visible:h-12 focus-visible:items-center focus-visible:justify-center focus-visible:gap-2 focus-visible:text-sm"
            >
              <X className="size-4" aria-hidden="true" /> {t.nav.closeMenu}
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
