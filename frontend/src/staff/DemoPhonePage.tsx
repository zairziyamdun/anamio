import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client';
import { useLocale } from '../i18n/use-locale';
import { Icon } from '../ui/icons';
import { Notice } from '../ui/Notice';
import { LoadState } from './LoadState';
import { PageHeader } from './PageHeader';
import { useLoad } from './use-load';

const REFRESH_MS = 3000;
const loadMessages = () => api.GET('/api/demo/messages');

export function DemoPhonePage() {
  const { t } = useTranslation();
  const { formatTime } = useLocale();
  const { data, status, reload } = useLoad(loadMessages);

  useEffect(() => {
    if (status === 404) return;
    const timer = setInterval(reload, REFRESH_MS);
    return () => clearInterval(timer);
  }, [reload, status]);

  return (
    <>
      <PageHeader
        title={t('staff.demoPhone')}
        text={status !== 404 && t('demo.description')}
      />
      {status === 404 && <Notice tone="info" title={t('demo.disabled')} />}
      {!data && status !== 404 && <LoadState status={status} reload={reload} />}
      {data?.length === 0 && (
        <div className="empty">
          <Icon name="mail" />
          <p>{t('demo.empty')}</p>
        </div>
      )}
      <ul className="messages">
        {data?.map((message) => (
          <li key={`${message.sentAt}${message.text}`} className="card">
            <time className="hint" dateTime={message.sentAt}>
              {formatTime(message.sentAt)}
            </time>
            <p>
              {message.text.split(/(https?:\/\/\S+)/).map((part) =>
                part.startsWith('http') ? (
                  <a key={part} href={part} target="_blank" rel="noreferrer">
                    {part}
                  </a>
                ) : (
                  part
                ),
              )}
            </p>
          </li>
        ))}
      </ul>
    </>
  );
}
