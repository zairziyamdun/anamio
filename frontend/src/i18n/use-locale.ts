import { DEFAULT_LOCALE, isLocale, type Locale } from '@anamio/shared';
import i18n from 'i18next';
import { useTranslation } from 'react-i18next';
import { formatDate, formatDateTime, formatDay, formatTime } from './format';

export const currentLocale = (): Locale => (isLocale(i18n.language) ? i18n.language : DEFAULT_LOCALE);

/** Язык интерфейса и форматы времени клиники. */
export function useLocale() {
  const { i18n: instance } = useTranslation();
  const locale = isLocale(instance.language) ? instance.language : DEFAULT_LOCALE;
  return {
    locale,
    pick: (text: { textRu: string; textKk: string }) => (locale === 'kk' ? text.textKk : text.textRu),
    formatTime,
    formatDateTime: (moment: string) => formatDateTime(moment, locale),
    formatDate,
    formatDay: (date: string) => formatDay(date, locale),
  };
}
