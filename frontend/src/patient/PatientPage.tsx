import { useEffect, useState, useSyncExternalStore } from 'react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router';
import { currentLocale } from '../i18n/use-locale';
import { LocaleSwitch } from '../ui/LocaleSwitch';
import { AccessScreen } from './AccessScreen';
import { ConsentScreen } from './ConsentScreen';
import { createDraftStore } from './draft-store';
import { FormScreen } from './FormScreen';
import { intakeApi } from './intake-api';
import { IntakeSession } from './intake-session';

const store = createDraftStore();

export function PatientPage() {
  const { token = '' } = useParams();
  return <Intake key={token} token={token} />;
}

function Intake({ token }: { token: string }) {
  const { t } = useTranslation();
  const [session] = useState(() => new IntakeSession(token, intakeApi, store, currentLocale));
  const state = useSyncExternalStore(session.subscribe, session.getState);
  useEffect(() => session.start(), [session]);

  const { phase, draft } = state;
  return (
    <main className="page">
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
    </main>
  );
}
