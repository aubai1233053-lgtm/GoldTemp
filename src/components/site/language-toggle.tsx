import Link from "next/link";
import { cn } from "@/lib/utils";

type LanguageToggleProps = {
  locale: string;
  switchHref: string;
  onSwitch?: () => void;
  label: string;
  className?: string;
};

/** Single control that switches EN ↔ AR. */
export function LanguageToggle({ locale, switchHref, onSwitch, label, className }: LanguageToggleProps) {
  const next = locale === "ar" ? "EN" : "AR";
  const nextLang = locale === "ar" ? "en" : "ar";

  return (
    <Link
      href={switchHref}
      onClick={onSwitch}
      hrefLang={nextLang}
      lang={nextLang}
      aria-label={label}
      className={cn(
        "inline-flex h-10 min-w-10 items-center justify-center border border-gold/45 px-3 text-[0.68rem] font-medium tracking-[0.16em] text-gold uppercase transition-[color,background-color,border-color,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:border-gold hover:bg-gold hover:text-on-gold hover:shadow-[0_8px_20px_color-mix(in_oklab,var(--color-gold)_20%,transparent)]",
        className,
      )}
    >
      {next}
    </Link>
  );
}
