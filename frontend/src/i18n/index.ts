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

const saved = localStorage.getItem(STORAGE_KEY);

i18n.on('languageChanged', (locale) => {
  document.documentElement.lang = locale;
  localStorage.setItem(STORAGE_KEY, locale);
});

void i18n.use(initReactI18next).init({
  resources,
  lng: isLocale(saved) ? saved : DEFAULT_LOCALE,
  fallbackLng: DEFAULT_LOCALE,
  interpolation: { escapeValue: false },
});

export default i18n;
