import Link from "next/link";
import { cn } from "@/lib/utils";

type LanguageToggleProps = {
  locale: string;
  switchHref: string;
  onSwitch?: () => void;
  label: string;
  className?: string;
};

const OPTIONS = {
  ar: { short: "ع", lang: "ar" },
  en: { short: "EN", lang: "en" },
} as const;

/**
 * Single control that switches EN ↔ AR: a pill holding both languages, the current one on a gold
 * thumb. Hovering or focusing it slides the thumb over to the other language before you follow it.
 */
export function LanguageToggle({ locale, switchHref, onSwitch, label, className }: LanguageToggleProps) {
  const current = locale === "ar" ? OPTIONS.ar : OPTIONS.en;
  const next = locale === "ar" ? OPTIONS.en : OPTIONS.ar;

  return (
    <Link
      href={switchHref}
      onClick={onSwitch}
      hrefLang={next.lang}
      aria-label={label}
      className={cn("chrome-lang", className)}
    >
      <span aria-hidden="true" className="chrome-lang__thumb" />
      <span aria-hidden="true" lang={current.lang} className="chrome-lang__opt is-current">
        {current.short}
      </span>
      <span aria-hidden="true" lang={next.lang} className="chrome-lang__opt is-next">
        {next.short}
      </span>
    </Link>
  );
}
