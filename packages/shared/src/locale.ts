/** Языки интерфейса и шаблонов. Казахский — `kk` по ISO 639-1. */
export const LOCALES = ['ru', 'kk'] as const;

export type Locale = (typeof LOCALES)[number];

export const DEFAULT_LOCALE: Locale = 'ru';

export function isLocale(value: unknown): value is Locale {
  return LOCALES.some((locale) => locale === value);
}
