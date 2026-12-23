import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Notice } from '../ui/Notice';
import type { IntakeSession } from './intake-session';

export function AccessScreen({ session, expired }: { session: IntakeSession; expired: boolean }) {
  const { t } = useTranslation();
  const [codeSent, setCodeSent] = useState(false);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function requestCode() {
    setBusy(true);
    setError(null);
    setInfo(null);
    const status = await session.requestCode();
    setBusy(false);
    if (status === 204 || status === 429) {
      setCodeSent(true);
      setInfo(t(status === 204 ? 'access.sent' : 'access.alreadySent'));
    } else if (status !== 410) {
      setError(t(status === 0 ? 'error.network' : 'access.notSent'));
    }
  }

  async function verify(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    const status = await session.verifyCode(code);
    setBusy(false);
    if (status === 200 || status === 410) return;
    setCode('');
    if (status === 401) setError(t('access.wrong'));
    else if (status === 429) setError(t('error.tooMany'));
    else setError(t(status === 0 ? 'error.network' : 'error.unknown'));
  }

  return (
    <section className="card">
      <h1>{t('access.title')}</h1>
      {expired && <Notice tone="warning" title={t('access.expired')} />}
      {!codeSent && <p>{t('access.description')}</p>}
      {info && <Notice tone="info" title={info} />}
      {error && <Notice tone="error" title={error} />}
      {codeSent ? (
        <form onSubmit={(event) => void verify(event)}>
          <label className="field">
            {t('access.code')}
            <input
              className="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="\d{6}"
              maxLength={6}
              required
              autoFocus
              value={code}
              onChange={(event) => setCode(event.target.value.replace(/\D/g, ''))}
            />
          </label>
          <div className="actions">
            <button type="submit" className="button primary" disabled={busy || code.length < 6}>
              {t('access.submit')}
            </button>
            <button
              type="button"
              className="button ghost"
              disabled={busy}
              onClick={() => void requestCode()}
            >
              {t('access.resend')}
            </button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          className="button primary"
          disabled={busy}
          onClick={() => void requestCode()}
        >
          {t('access.request')}
        </button>
      )}
    </section>
  );
}
