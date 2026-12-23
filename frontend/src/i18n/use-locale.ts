import { CLINIC_TIME_ZONE, DEFAULT_LOCALE, isLocale, type Locale } from '@anamio/shared';
import i18n from 'i18next';
import { useTranslation } from 'react-i18next';

export const currentLocale = (): Locale => (isLocale(i18n.language) ? i18n.language : DEFAULT_LOCALE);

/** Язык интерфейса и форматы времени клиники. */
export function useLocale() {
  const { i18n: instance } = useTranslation();
  const locale = isLocale(instance.language) ? instance.language : DEFAULT_LOCALE;
  const format = (options: Intl.DateTimeFormatOptions) => {
    const formatter = new Intl.DateTimeFormat(locale, { timeZone: CLINIC_TIME_ZONE, ...options });
    return (moment: string) => formatter.format(new Date(moment));
  };
  return {
    locale,
    pick: (text: { textRu: string; textKk: string }) => (locale === 'kk' ? text.textKk : text.textRu),
    formatTime: format({ hour: '2-digit', minute: '2-digit' }),
    formatDateTime: format({ day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }),
    /** Дата без времени: YYYY-MM-DD → ДД.ММ.ГГГГ */
    formatDate: (date: string) => date.split('-').reverse().join('.'),
  };
}
