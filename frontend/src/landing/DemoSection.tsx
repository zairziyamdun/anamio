import { type IntakeSummary, visibleQuestions } from '@anamio/shared';
import {
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import { useTranslation } from 'react-i18next';
import { formatDate } from '../i18n/format';
import { useLocale } from '../i18n/use-locale';
import { type IntakeSession, validAnswers } from '../patient/intake-session';
import { IntakeView } from '../patient/IntakeView';
import { IntakeStatus } from '../staff/IntakeStatus';
import { SummaryView } from '../staff/SummaryView';
import { Notice } from '../ui/Notice';
import { useCopy } from './copy';
import { NOT_PHONE, useMotion } from './motion';
import { growFrame } from './scenes';
import { createDemoSession, DEMO_QUESTIONS, demoVisit, exampleSummary } from './demo-session';

export type DemoTab = 'patient' | 'doctor';
const TABS: DemoTab[] = ['patient', 'doctor'];

interface Props {
  tab: DemoTab;
  onTab: (tab: DemoTab) => void;
}

export function DemoSection({ tab, onTab }: Props) {
  const copy = useCopy();
  const { demo } = copy;
  const [own, setOwn] = useState<IntakeSummary | null>(null);
  const [confirmedAt, setConfirmedAt] = useState<string | null>(null);
  const [{ session, attempt }, setRun] = useState(() => ({
    session: createDemoSession(submitted),
    attempt: 0,
  }));
  const root = useRef<HTMLElement>(null);
  useMotion(root, growFrame, NOT_PHONE);

  const open = (next: DemoTab) => {
    onTab(next);
    root.current?.querySelector<HTMLElement>(`#tab-${next}`)?.focus();
  };

  function move(event: KeyboardEvent) {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    open(tab === 'patient' ? 'doctor' : 'patient');
  }

  function submitted(summary: IntakeSummary) {
    setConfirmedAt(null);
    setOwn(summary);
  }

  function restart() {
    setOwn(null);
    setConfirmedAt(null);
    setRun({ session: createDemoSession(submitted), attempt: attempt + 1 });
    open('patient');
  }

  function confirm() {
    setConfirmedAt(new Date().toISOString());
    // Кнопка исчезнет, а фокус должен остаться в сводке
    root.current?.querySelector<HTMLElement>('#panel-doctor')?.focus({ preventScroll: true });
  }

  const next = confirmedAt ? demo.finish : demo.review;

  return (
    <section ref={root} id="demo" className="demo" aria-labelledby="demo-title">
      <div className="wrap">
        <header>
          <h2 id="demo-title">{demo.title}</h2>
          <p className="lead">{demo.text}</p>
        </header>
        <div className="demo-frame panel">
          <div
            role="tablist"
            aria-label={demo.tabs}
            className="demo-tabs"
            data-tab={tab}
            onKeyDown={move}
          >
            {TABS.map((name) => (
              <button
                key={name}
                type="button"
                role="tab"
                id={`tab-${name}`}
                aria-selected={tab === name}
                aria-controls={`panel-${name}`}
                tabIndex={tab === name ? 0 : -1}
                onClick={() => onTab(name)}
              >
                <strong>{demo[name].title}</strong>
                <span>{demo[name].text}</span>
              </button>
            ))}
          </div>
          <div className="demo-stage">
            <div
              role="tabpanel"
              id="panel-patient"
              aria-labelledby="tab-patient"
              hidden={tab !== 'patient'}
              className="phone"
            >
              <PatientDemo key={attempt} session={session} onDone={() => open('doctor')} />
            </div>
            <div
              role="tabpanel"
              id="panel-doctor"
              aria-labelledby="tab-doctor"
              tabIndex={0}
              hidden={tab !== 'doctor'}
              className="window sheet"
            >
              <DoctorDemo own={own} confirmedAt={confirmedAt} onConfirm={confirm} />
            </div>
          </div>
          <aside className="demo-aside">
            {tab === 'patient' ? (
              <Outline key={attempt} session={session} own={own} />
            ) : (
              <div className="demo-note" role="status">
                {own || confirmedAt ? (
                  <>
                    <h3>{next.title}</h3>
                    <p>{next.text}</p>
                  </>
                ) : (
                  <p>{demo.example}</p>
                )}
              </div>
            )}
            {own || confirmedAt ? (
              <button type="button" className="button outline" onClick={restart}>
                {demo.restart}
              </button>
            ) : (
              tab === 'doctor' && (
                <button type="button" className="button outline" onClick={() => open('patient')}>
                  {copy.roles.patient.action}
                </button>
              )
            )}
            <p className="demo-saved">{demo.saved}</p>
          </aside>
        </div>
      </div>
    </section>
  );
}

function PatientDemo({ session, onDone }: { session: IntakeSession; onDone: () => void }) {
  const { demo } = useCopy();
  const { phase } = useSyncExternalStore(session.subscribe, session.getState);
  useEffect(() => {
    const stop = session.start();
    // Код в демо не спрашиваем: ссылки и чата здесь нет
    void session.verifyCode('');
    return stop;
  }, [session]);

  return (
    <>
      {phase !== 'loading' && phase !== 'access' && <IntakeView session={session} />}
      {phase === 'sent' && (
        <button type="button" className="button primary" onClick={onDone}>
          {demo.openSummary}
        </button>
      )}
    </>
  );
}

const GROUPS = ['ALLERGY', 'MEDICATION', 'COMPLAINT'] as const;

/** Будущая сводка: штрих на каждый вопрос, заполненный — если на него ответили. */
function Outline({ session, own }: { session: IntakeSession; own: IntakeSummary | null }) {
  const { demo } = useCopy();
  const { draft } = useSyncExternalStore(session.subscribe, session.getState);
  const answers = draft ? validAnswers(draft) : new Map();
  const lines = own
    ? own.items.map(({ questionId, tag, valueRu }) => ({
        id: questionId,
        tag,
        filled: valueRu !== null,
      }))
    : visibleQuestions(DEMO_QUESTIONS, answers).map(({ id, tag }) => ({
        id,
        tag,
        filled: answers.has(id),
      }));

  return (
    <div className="demo-note">
      <h3>{demo.outline.title}</h3>
      <p>{demo.outline.text}</p>
      <div className="demo-outline" aria-hidden="true">
        {GROUPS.map((group) => (
          <OutlineGroup key={group} name={demo.groups[group]}>
            {lines
              .filter(({ tag }) => tag === group)
              .map(({ id, filled }) => (
                <span key={id} className={filled ? 'filled' : undefined} />
              ))}
          </OutlineGroup>
        ))}
      </div>
    </div>
  );
}

function OutlineGroup({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div>
      <p>{name}</p>
      <div>{children}</div>
    </div>
  );
}

function DoctorDemo({
  own,
  confirmedAt,
  onConfirm,
}: {
  own: IntakeSummary | null;
  confirmedAt: string | null;
  onConfirm: () => void;
}) {
  const { t } = useTranslation();
  const { demo } = useCopy();
  const { formatDateTime } = useLocale();
  const [example] = useState(exampleSummary);

  return (
    <>
      <header>
        <div>
          <p className="screen-title">Вымышленный Алихан</p>
          <p className="hint">
            {formatDateTime(demoVisit())} · {t('staff.born', { date: formatDate('1985-03-12') })}
          </p>
        </div>
        <IntakeStatus status={confirmedAt ? 'CONFIRMED' : 'SUBMITTED'} />
      </header>
      {own && <p className="hint">{demo.own}</p>}
      <SummaryView summary={own ?? example} />
      <div className="demo-confirm">
        {confirmedAt ? (
          <Notice
            tone="success"
            title={t('card.confirmed', { date: formatDateTime(confirmedAt) })}
          />
        ) : (
          <>
            <p>{t('card.confirmHint')}</p>
            <button type="button" className="button primary" onClick={onConfirm}>
              {t('card.confirm')}
            </button>
          </>
        )}
      </div>
    </>
  );
}
