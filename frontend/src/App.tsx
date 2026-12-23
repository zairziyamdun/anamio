import { LOCALES, type Locale } from '@anamio/shared';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from './api/client';

const LOCALE_NAMES: Record<Locale, string> = { ru: 'Русский', kk: 'Қазақша' };

type ServerState = 'checking' | 'ok' | 'unavailable';

export function App() {
  const { t, i18n } = useTranslation();
  const [server, setServer] = useState<ServerState>('checking');

  useEffect(() => {
    let active = true;
    api
      .GET('/api/health')
      .then(({ data }) => active && setServer(data ? 'ok' : 'unavailable'))
      .catch(() => active && setServer('unavailable'));
    return () => {
      active = false;
    };
  }, []);

  return (
    <main>
      <div role="group" aria-label={t('language')} className="locales">
        {LOCALES.map((locale) => (
          <button
            key={locale}
            type="button"
            lang={locale}
            aria-pressed={i18n.language === locale}
            onClick={() => void i18n.changeLanguage(locale)}
          >
            {LOCALE_NAMES[locale]}
          </button>
        ))}
      </div>
      <h1>{t('title')}</h1>
      <p>{t('description')}</p>
      <p role="status">{t(`server.${server}`)}</p>
    </main>
  );
}
