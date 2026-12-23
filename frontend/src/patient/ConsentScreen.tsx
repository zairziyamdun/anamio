import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useLocale } from '../i18n/use-locale';
import { Notice } from '../ui/Notice';
import type { Draft } from './draft-store';
import type { IntakeSession } from './intake-session';

export function ConsentScreen({ session, form }: { session: IntakeSession; form: Draft['form'] }) {
  const { t } = useTranslation();
  const { formatDateTime } = useLocale();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function start(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    const status = await session.giveConsent();
    setBusy(false);
    setFailed(status !== 204);
  }

  return (
    <form className="card" onSubmit={(event) => void start(event)}>
      <h1>{t('consent.title')}</h1>
      <p>
        {t('consent.visit', {
          date: formatDateTime(form.startsAt),
          doctor: form.doctorName,
        })}
      </p>
      <p>{t('consent.purpose')}</p>
      {failed && <Notice tone="error" title={t('error.network')} />}
      <label className="choice">
        <input type="checkbox" required />
        {t('consent.agree')}
      </label>
      <button type="submit" className="button primary" disabled={busy}>
        {t('consent.start')}
      </button>
    </form>
  );
}
