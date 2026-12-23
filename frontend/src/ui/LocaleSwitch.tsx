import { LOCALES, type Locale } from '@anamio/shared';
import { useTranslation } from 'react-i18next';
import { chooseLocale } from '../i18n';

const LOCALE_NAMES: Record<Locale, string> = { ru: 'Русский', kk: 'Қазақша' };

export function LocaleSwitch() {
  const { t, i18n } = useTranslation();
  return (
    <div role="group" aria-label={t('language')} className="locales">
      {LOCALES.map((locale) => (
        <button
          key={locale}
          type="button"
          lang={locale}
          aria-pressed={i18n.language === locale}
          onClick={() => void chooseLocale(locale)}
        >
          {LOCALE_NAMES[locale]}
        </button>
      ))}
    </div>
  );
}
