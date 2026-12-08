"use client";

import {
  BookOpen,
  ExternalLink,
  Gem,
  House,
  Languages,
  Layers,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  UserRound,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { GemMark } from "@/components/brand/logo";
import type { AdminDictionary } from "@/i18n/admin";
import { otherLocale, type Locale } from "@/i18n/config";
import { logoutAction } from "@/lib/actions/auth";
import { cn } from "@/lib/utils";

/** `base` is the private dashboard address, passed from the server so it never sits in a script file. */
export function AdminNav({ locale, email, t, base }: { locale: Locale; email: string; t: AdminDictionary["nav"]; base: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  const items = [
    { href: base, label: t.overview, icon: LayoutDashboard, exact: true },
    { href: `${base}/pieces`, label: t.pieces, icon: Gem },
    { href: `${base}/collections`, label: t.collections, icon: Layers },
    { href: `${base}/homepage`, label: t.homepage, icon: House },
    { href: `${base}/about`, label: t.about, icon: BookOpen },
    { href: `${base}/settings`, label: t.settings, icon: Settings },
    { href: `${base}/account`, label: t.account, icon: UserRound },
  ];

  const switchHref = `/${otherLocale(locale)}${pathname.slice(locale.length + 1)}`;

  // Close the drawer after navigating.
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        menuButton.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  const nav = (
    <nav aria-label={t.menu} className="flex flex-1 flex-col gap-1">
      {items.map(({ href, label, icon: Icon, exact }) => {
        const active = exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "group relative flex items-center gap-3 px-4 py-2.5 text-sm transition-colors",
              active ? "bg-gold/10 text-gold-light" : "text-mist hover:bg-white/[0.03] hover:text-ivory",
            )}
          >
            <span
              aria-hidden
              className={cn("absolute inset-y-1.5 start-0 w-px bg-gold transition-opacity", active ? "opacity-100" : "opacity-0")}
            />
            <Icon className="size-4 shrink-0" aria-hidden strokeWidth={1.5} />
            {label}
          </Link>
        );
      })}
    </nav>
  );

  const footer = (
    <div className="flex flex-col gap-1 border-t border-[#241f18] pt-4">
      <a
        href={`/${locale}`}
        target="_blank"
        rel="noopener"
        className="flex items-center gap-3 px-4 py-2 text-sm text-mist transition-colors hover:text-ivory"
      >
        <ExternalLink className="size-4" aria-hidden strokeWidth={1.5} />
        {t.viewSite}
      </a>
      <Link
        href={switchHref}
        hrefLang={otherLocale(locale)}
        className="flex items-center gap-3 px-4 py-2 text-sm text-mist transition-colors hover:text-ivory"
      >
        <Languages className="size-4" aria-hidden strokeWidth={1.5} />
        <span lang={otherLocale(locale)}>{t.language}</span>
      </Link>
      <form action={logoutAction}>
        <input type="hidden" name="locale" value={locale} />
        <button
          type="submit"
          className="flex w-full items-center gap-3 px-4 py-2 text-start text-sm text-mist transition-colors hover:text-danger"
        >
          <LogOut className="size-4 flip-rtl" aria-hidden strokeWidth={1.5} />
          {t.logout}
        </button>
      </form>
      <p className="mt-3 truncate px-4 text-[11px] text-mist/70" title={email}>
        {t.signedInAs} <span className="text-mist" dir="ltr">{email}</span>
      </p>
    </div>
  );

  const brand = (
    <Link href={base} className="flex items-center gap-3 px-4">
      <GemMark className="size-8 text-gold" />
      <span className="flex flex-col leading-tight">
        <span className="font-display text-lg text-ivory [:lang(ar)_&]:text-base">{locale === "ar" ? "محمد الخفاجي" : "Al-Khafaji"}</span>
        <span className="text-[11px] text-gold/80">{t.brand}</span>
      </span>
    </Link>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 start-0 z-30 hidden w-64 flex-col gap-8 border-e border-[#241f18] bg-ink-2 py-6 lg:flex">
        {brand}
        {nav}
        {footer}
      </aside>

      {/* Mobile top bar */}
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-[#241f18] bg-ink-2/95 py-3 pe-3 backdrop-blur lg:hidden">
        {brand}
        <button
          ref={menuButton}
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="admin-drawer"
          aria-label={t.menu}
          className="admin-icon-btn size-10"
        >
          {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
        </button>
      </div>
      {open ? (
        <div className="fixed inset-0 top-[65px] z-20 lg:hidden">
          <button type="button" aria-label={t.menu} tabIndex={-1} className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <div id="admin-drawer" className="relative flex max-h-full flex-col gap-6 overflow-y-auto border-b border-[#241f18] bg-ink-2 py-4 animate-fade-in">
            {nav}
            {footer}
          </div>
        </div>
      ) : null}
    </>
  );
}
