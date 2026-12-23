import { DEFAULT_LOCALE, isLocale, type Locale } from '@anamio/shared';
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { kk } from './kk';
import { type Messages, ru } from './ru';

const STORAGE_KEY = 'anamio.locale';

const resources: Record<Locale, { translation: Messages }> = {
  ru: { translation: ru },
  kk: { translation: kk },
};

/** Выбор человека важнее языка из ссылки (`?lang=kk`). */
function initialLocale(): Locale {
  const candidates = [
    localStorage.getItem(STORAGE_KEY),
    new URLSearchParams(window.location.search).get('lang'),
  ];
  return candidates.find(isLocale) ?? DEFAULT_LOCALE;
}

i18n.on('languageChanged', (locale) => {
  document.documentElement.lang = locale;
});

void i18n.use(initReactI18next).init({
  resources,
  lng: initialLocale(),
  fallbackLng: DEFAULT_LOCALE,
  interpolation: { escapeValue: false },
});

/** Меняет язык и запоминает выбор. Язык из ссылки не запоминаем: человек его не выбирал. */
export async function chooseLocale(locale: Locale): Promise<void> {
  localStorage.setItem(STORAGE_KEY, locale);
  await i18n.changeLanguage(locale);
}

export default i18n;
