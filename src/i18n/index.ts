import ar from "./dictionaries/ar";
import en, { type Dictionary } from "./dictionaries/en";
import type { Locale } from "./config";

export type { Dictionary };
export { format, formatNumber, plural, type PluralForms } from "./format";

const dictionaries: Record<Locale, Dictionary> = { ar, en };

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}
