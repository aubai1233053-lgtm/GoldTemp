import { intlLocale, type Locale } from "./config";

/** Replace {placeholders} in a translated string. */
export function format(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => (key in values ? String(values[key]) : match));
}

export type PluralForms = {
  zero: string;
  one: string;
  two: string;
  few: string;
  many: string;
  other: string;
};

export function formatNumber(locale: Locale, n: number, options?: Intl.NumberFormatOptions): string {
  return new Intl.NumberFormat(intlLocale[locale], options).format(n);
}

/** Correct plural form for the locale (Arabic has six plural categories). */
export function plural(locale: Locale, n: number, forms: PluralForms): string {
  if (n === 0) return format(forms.zero, { n });
  const rule = new Intl.PluralRules(intlLocale[locale]).select(n) as keyof PluralForms;
  return format(forms[rule] ?? forms.other, { n: formatNumber(locale, n) });
}

/** Normalises Arabic and Latin text for forgiving search (diacritics, alef/yaa/taa marbuta variants). */
export function normalizeSearch(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ًͯ-ٰٟـ]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/\s+/g, " ")
    .trim();
}
