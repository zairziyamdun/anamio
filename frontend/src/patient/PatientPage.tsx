import { useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { currentLocale } from '../i18n/use-locale';
import { createDraftStore } from './draft-store';
import { intakeApi } from './intake-api';
import { IntakeSession } from './intake-session';
import { IntakeView } from './IntakeView';

const store = createDraftStore();

export function PatientPage() {
  const { token = '' } = useParams();
  return <Intake key={token} token={token} />;
}

function Intake({ token }: { token: string }) {
  const [session] = useState(() => new IntakeSession(token, intakeApi, store, currentLocale));
  useEffect(() => session.start(), [session]);
  return (
    <main className="page">
      <IntakeView session={session} />
    </main>
  );
}
