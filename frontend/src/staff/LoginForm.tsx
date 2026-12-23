import { type FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client';
import type { components } from '../api/schema';
import { LocaleSwitch } from '../ui/LocaleSwitch';
import { Notice } from '../ui/Notice';

type User = components['schemas']['UserDto'];

export function LoginForm({ onLogin }: { onLogin: (user: User) => void }) {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function login(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const { data, response } = await api.POST('/api/auth/login', { body: { email, password } });
      if (data) return onLogin(data);
      if (response.status === 401) setError(t('login.wrong'));
      else setError(t(response.status === 429 ? 'error.tooMany' : 'error.unknown'));
    } catch {
      setError(t('error.network'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="page">
      <LocaleSwitch />
      <form className="card" onSubmit={(event) => void login(event)}>
        <h1>{t('login.title')}</h1>
        {error && <Notice tone="error" title={error} />}
        <label className="field">
          {t('login.email')}
          <input
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        <label className="field">
          {t('login.password')}
          <input
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </label>
        <button type="submit" className="button primary" disabled={busy}>
          {t('login.submit')}
        </button>
      </form>
    </main>
  );
}
