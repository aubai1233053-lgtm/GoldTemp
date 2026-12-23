"use client";

import { LayoutGroup, motion, useMotionValueEvent, useReducedMotion, useScroll } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Logo } from "@/components/brand/logo";
import { ChromeMenu, coverWidth } from "@/components/site/chrome-menu";
import { useParkIdsWhileHidden } from "@/components/site/chrome-page-transition";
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

const EASE_LUXE = [0.22, 1, 0.36, 1] as const;
/** Below this the header always shows; scrolling further down tucks it away. */
const HIDE_AFTER = 140;
/** Ignore jitter: a scroll step must be at least this many px to change direction. */
const STEP = 6;

export function Header({ whatsappHref, phone, phoneHref }: HeaderProps) {
  const { locale, t } = useI18n();
  const pathname = usePathname();
  const reduce = useReducedMotion() ?? false;
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  /** Whether the always-dark hero of the page at `path` is on screen (only the home page has one). */
  const [hero, setHero] = useState<{ path: string; visible: boolean }>({ path: "", visible: false });
  const [menuOpen, setMenuOpen] = useState(false);
  /** Where the molten drop rests while the pointer (or keyboard focus) visits another link. */
  const [preview, setPreview] = useState<string | null>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const menuOpenRef = useRef(menuOpen);
  const reduceRef = useRef(reduce);

  useEffect(() => {
    menuOpenRef.current = menuOpen;
    reduceRef.current = reduce;
  }, [menuOpen, reduce]);

  const { scrollY, scrollYProgress } = useScroll();

  // Compact bar once the page moves; tuck the header away while reading down, bring it back on the
  // way up. Never while the menu is open, with reduced motion, or while focus is inside it.
  useMotionValueEvent(scrollY, "change", (y) => {
    setScrolled(y > 48);
    if (menuOpenRef.current || reduceRef.current) return;
    // Keyboard focus keeps it in view. A link clicked with the mouse keeps focus too (and still has
    // it on the next page), so only :focus-visible counts — or the header would never tuck away.
    if (headerRef.current?.querySelector(":focus-visible")) return setHidden(false);
    const prev = scrollY.getPrevious() ?? y;
    const delta = y - prev;
    if (y < HIDE_AFTER) setHidden(false);
    else if (delta > STEP) setHidden(true);
    else if (delta < -STEP) setHidden(false);
  });

  useEffect(() => {
    // A reload can land mid-page: pick up the compact bar on the first frame.
    const frame = requestAnimationFrame(() => setScrolled(window.scrollY > 48));
    // The page transition's arch (chrome.css) grows to exactly the width that covers the screen.
    const root = document.documentElement;
    const setCover = () => root.style.setProperty("--chrome-cover", `${Math.round(coverWidth(window.innerWidth, window.innerHeight))}px`);
    setCover();
    window.addEventListener("resize", setCover);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", setCover);
    };
  }, []);

  // While Next keeps this language's site hidden (after a switch to the other), its ids are parked.
  useParkIdsWhileHidden(headerRef, undefined, true);

  useEffect(() => {
    // The shown page's hero: Next keeps pages it has hidden in the document, the other language's too.
    const site = headerRef.current?.closest("[data-site]") ?? document;
    const heroEl = [...site.querySelectorAll("[data-hero]")].find((el) => el.getClientRects().length > 0);
    if (!heroEl) return;
    // Is the hero under the header? The observed band is the top strip of the screen (about the
    // header's height), so a tall, pinned hero counts for exactly as long as it sits behind the bar.
    const io = new IntersectionObserver(([entry]) => setHero({ path: pathname, visible: entry.isIntersecting }), {
      rootMargin: "0px 0px -91% 0px",
    });
    io.observe(heroEl);
    return () => io.disconnect();
  }, [pathname]);
  const overHero = hero.path === pathname && hero.visible;

  // The menu is a phone/tablet layer (lg:hidden): if the window grows past that while it is open,
  // close it, or the page would stay scroll-locked and inert behind an invisible dialog.
  useEffect(() => {
    if (!menuOpen) return;
    const wide = window.matchMedia("(min-width: 64rem)");
    const onChange = () => wide.matches && setMenuOpen(false);
    wide.addEventListener("change", onChange);
    return () => wide.removeEventListener("change", onChange);
  }, [menuOpen]);
  /** The header never tucks away while the menu is open or with reduced motion. */
  const tucked = hidden && !menuOpen && !reduce;

  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setPreview(null);
    setHidden(false);
    if (menuOpen) setMenuOpen(false);
  }

  /**
   * The header turns "over the plum menu" (pearl text, no bar) only once the rising arch has covered
   * the top of the screen, and turns back only once the sinking arch has uncovered it again. Doing
   * this in one place, rather than with CSS delays, keeps every child (theme icon, language pill)
   * in step with the bar, so nothing goes pearl-on-pearl or flashes a pearl bar over the plum.
   */
  const [menuVeil, setMenuVeil] = useState(false);
  useEffect(() => {
    if (menuOpen === menuVeil) return;
    const id = window.setTimeout(() => setMenuVeil(menuOpen), reduce ? 0 : menuOpen ? 420 : 480);
    return () => window.clearTimeout(id);
  }, [menuOpen, menuVeil, reduce]);

  // While the menu's room covers the page, <html data-menu-open> lets costly page layers (the hero's
  // WebGL field) pause; it clears as soon as the room starts to close, so they are live again as the
  // arch sinks and uncovers them.
  const menuCovers = menuOpen && menuVeil;
  useEffect(() => {
    if (!menuCovers) return;
    const root = document.documentElement;
    root.setAttribute("data-menu-open", "");
    return () => root.removeAttribute("data-menu-open");
  }, [menuCovers]);

  /**
   * Over the always-dark hero (or the plum menu) the header keeps pearl text in both themes; once it
   * is a compact bar there, the bar is smoked plum glass rather than pearl (chrome.css).
   */
  const onDarkField = overHero || menuVeil;
  const surface = scrolled && !menuVeil;

  const base = `/${locale}`;
  const links = [
    { href: base, label: t.nav.home },
    { href: `${base}/collections`, label: t.nav.collections },
    { href: `${base}/gallery`, label: t.nav.gallery },
    { href: `${base}/about`, label: t.nav.about },
    { href: `${base}/contact`, label: t.nav.contact },
  ];
  const isActive = (href: string) => (href === base ? pathname === base : pathname === href || pathname.startsWith(`${href}/`));
  const activeHref = links.find((l) => isActive(l.href))?.href ?? null;
  const dropAt = preview ?? activeHref;

  const target = otherLocale(locale);
  const switchHref = `/${target}${pathname.slice(locale.length + 1)}`;
  const rememberLocale = () => {
    document.cookie = `${LOCALE_COOKIE}=${target}; path=/; max-age=31536000; samesite=lax`;
  };

  const closeMenu = useCallback(() => {
    setMenuOpen(false);
    menuButtonRef.current?.focus();
  }, []);

  return (
    <>
      <motion.header
        ref={headerRef}
        className="chrome-header fixed inset-x-0 top-0 z-50"
        data-tucked={tucked || undefined}
        data-surface={surface || undefined}
        data-dark={onDarkField || undefined}
        data-menu={menuOpen || undefined}
        initial={false}
        animate={{ y: tucked ? "-100%" : "0%" }}
        transition={{ duration: tucked ? 0.5 : 0.7, ease: EASE_LUXE }}
        onFocusCapture={() => setHidden(false)}
      >
        <div className="chrome-header__bar">
          <nav
            aria-label={t.nav.primary}
            className={cn(
              "shell relative flex items-center justify-between transition-[height] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]",
              surface ? "h-14" : "h-16 lg:h-[4.75rem]",
            )}
          >
            <Link href={base} className="chrome-logo relative z-10 shrink-0" aria-label={t.brand.name}>
              <span className={cn("chrome-mark", surface && "is-compact")}>
                <Logo locale={locale} size="md" markOnly />
              </span>
            </Link>

            <LayoutGroup id="chrome-nav">
              <ul
                className="absolute inset-x-0 top-1/2 z-0 hidden -translate-y-1/2 items-center justify-center gap-1 lg:flex xl:gap-3"
                onPointerLeave={() => setPreview(null)}
              >
                {links.map((link) => {
                  const active = link.href === activeHref;
                  return (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        aria-current={active ? "page" : undefined}
                        onPointerEnter={(e) => e.pointerType !== "touch" && setPreview(link.href)}
                        onFocus={() => setPreview(link.href)}
                        onBlur={() => setPreview(null)}
                        className={cn("chrome-nav__link", active && "is-active")}
                      >
                        <span className="relative">{link.label}</span>
                        {dropAt === link.href && (
                          <motion.span
                            layoutId="chrome-nav-drop"
                            aria-hidden="true"
                            className={cn("chrome-nav__drop", dropAt !== activeHref && "is-preview")}
                            transition={{ type: "spring", stiffness: 420, damping: 34, mass: 0.7 }}
                          />
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </LayoutGroup>

            <div className="chrome-header__tools relative z-10 flex items-center gap-1.5 sm:gap-2.5">
              <ThemeToggle />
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
                className="chrome-burger lg:hidden"
                data-open={menuOpen || undefined}
              >
                <span aria-hidden="true" className="chrome-burger__lines">
                  <span />
                  <span />
                </span>
              </button>
              <noscript>
                <a href="#site-links" aria-label={t.nav.menu} className="chrome-burger chrome-burger--nojs lg:hidden">
                  <span aria-hidden="true" className="chrome-burger__lines">
                    <span />
                    <span />
                  </span>
                </a>
              </noscript>
            </div>
          </nav>
        </div>
      </motion.header>

      {/* Without JavaScript the menu button and the theme switch cannot work: hide them rather than
          leave dead controls; on phones a plain link to the footer's links stands in for the menu. The
          header never gets its backdrop either, so it stays at the top of the page instead of fixed
          over the content scrolling beneath it. */}
      <noscript>
        <style>
          {".chrome-burger:not(.chrome-burger--nojs),.chrome-theme{display:none!important}.chrome-header{position:absolute!important}"}
        </style>
      </noscript>

      {/* Not over the hero: there it would ride the top of the photograph as a stray gold line while
          the pinned hero scrolls (the bar's own gold border marks its edge there). */}
      <ScrollHairline progress={scrollYProgress} visible={surface && !overHero} lifted={tucked} />

      <ChromeMenu
        open={menuOpen}
        onClose={closeMenu}
        headerRef={headerRef}
        links={links}
        isActive={isActive}
        whatsappHref={whatsappHref}
        phone={phone}
        phoneHref={phoneHref}
      />
    </>
  );
}

/**
 * Reading progress: a molten hairline along the header's bottom edge. When the header tucks away
 * the line stays, riding the very top of the screen.
 *
 * Where CSS scroll timelines exist (Chrome, Safari) the line fills from one (chrome.css), with no
 * script on scroll. Elsewhere the reading position feeds a single variable, written only when its
 * rounded value changes.
 */
function ScrollHairline({
  progress,
  visible,
  lifted,
}: {
  progress: ReturnType<typeof useScroll>["scrollYProgress"];
  visible: boolean;
  lifted: boolean;
}) {
  const lineRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const line = lineRef.current;
    if (!line || CSS.supports("animation-timeline: scroll()")) return;
    let last = -1;
    const write = (v: number) => {
      const q = Math.round(v * 1000) / 1000;
      if (q === last) return;
      last = q;
      line.style.setProperty("--chrome-progress", String(q));
    };
    write(progress.get());
    return progress.on("change", write);
  }, [progress]);
  return (
    <motion.div
      aria-hidden="true"
      className="chrome-hairline pointer-events-none fixed inset-x-0 top-0 z-50 h-px"
      initial={false}
      animate={{ y: lifted ? 0 : 55, opacity: visible ? 1 : 0 }}
      transition={{ y: { duration: lifted ? 0.5 : 0.7, ease: EASE_LUXE }, opacity: { duration: 0.4 } }}
      style={{ viewTransitionName: "chrome-hairline" }}
    >
      <div ref={lineRef} className="chrome-hairline__line h-full w-full" />
    </motion.div>
  );
}
