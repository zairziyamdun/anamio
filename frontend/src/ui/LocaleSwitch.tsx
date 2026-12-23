import { LOCALES, type Locale } from '@anamio/shared';
import { useTranslation } from 'react-i18next';
import { chooseLocale } from '../i18n';

const LOCALE_NAMES: Record<Locale, string> = { ru: 'Русский', kk: 'Қазақша' };
const SHORT_NAMES: Record<Locale, string> = { ru: 'RU', kk: 'KZ' };

export function LocaleSwitch({ compact = false }: { compact?: boolean }) {
  const { t, i18n } = useTranslation();
  return (
    <div role="group" aria-label={t('language')} className={compact ? 'locales locales-compact' : 'locales'}>
      {LOCALES.map((locale) => (
        <button
          key={locale}
          type="button"
          lang={locale}
          aria-label={compact ? `${SHORT_NAMES[locale]}, ${LOCALE_NAMES[locale]}` : LOCALE_NAMES[locale]}
          aria-pressed={i18n.language === locale}
          onClick={() => void chooseLocale(locale)}
        >
          {(compact ? SHORT_NAMES : LOCALE_NAMES)[locale]}
        </button>
      ))}
    </div>
  );
}
