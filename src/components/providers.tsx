"use client";

import { MotionConfig } from "motion/react";
import { createContext, use, type ReactNode } from "react";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n";

type I18nValue = { locale: Locale; dir: "rtl" | "ltr"; t: Dictionary };

const I18nContext = createContext<I18nValue | null>(null);

export function Providers({ locale, dictionary, children }: { locale: Locale; dictionary: Dictionary; children: ReactNode }) {
  return (
    <I18nContext value={{ locale, dir: locale === "ar" ? "rtl" : "ltr", t: dictionary }}>
      <MotionConfig reducedMotion="user" transition={{ ease: [0.22, 1, 0.36, 1], duration: 0.9 }}>
        {children}
      </MotionConfig>
    </I18nContext>
  );
}

export function useI18n(): I18nValue {
  const value = use(I18nContext);
  if (!value) throw new Error("useI18n must be used inside <Providers>");
  return value;
}
