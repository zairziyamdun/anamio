import { useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { LocaleSwitch } from '../ui/LocaleSwitch';
import { AccessScreen } from './AccessScreen';
import { ConsentScreen } from './ConsentScreen';
import { FormScreen } from './FormScreen';
import type { IntakeSession } from './intake-session';

/** Экраны анкеты: вход, согласие, вопросы, отправка. */
export function IntakeView({ session }: { session: IntakeSession }) {
  const { t } = useTranslation();
  const state = useSyncExternalStore(session.subscribe, session.getState);
  const { phase, draft } = state;
  return (
    <>
      <header className="page-header">
        <LocaleSwitch />
        {phase === 'filling' && draft?.form.consentAt && (
          <p role="status" className={`sync sync-${state.sync}`}>
            {t(`sync.${state.sync}`)}
          </p>
        )}
      </header>
      {phase === 'loading' && <p>{t('loading')}</p>}
      {(phase === 'access' || (phase === 'filling' && state.needsLogin)) && (
        <AccessScreen session={session} expired={state.needsLogin} />
      )}
      {phase === 'filling' && draft && !draft.form.consentAt && !state.needsLogin && (
        <ConsentScreen session={session} form={draft.form} />
      )}
      {phase === 'filling' && draft?.form.consentAt && (
        <FormScreen session={session} state={state} draft={draft} />
      )}
      {(phase === 'sent' || phase === 'closed') && (
        <section className="card">
          <h1>{t(`${phase}.title`)}</h1>
          <p>{t(`${phase}.description`)}</p>
        </section>
      )}
    </>
  );
}
