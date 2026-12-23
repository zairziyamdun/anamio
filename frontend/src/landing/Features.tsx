import { type AnswerValue, buildSummary } from '@anamio/shared';
import { useEffect, useRef, useState } from 'react';
import { useLocale } from '../i18n/use-locale';
import { QuestionField } from '../patient/QuestionField';
import { SummaryView } from '../staff/SummaryView';
import { useCopy } from './copy';
import { ALLERGY, ALLERGY_DETAILS, DEMO_QUESTIONS, EXAMPLE } from './demo-session';
import { TileIcon } from './icons';
import { useMotion } from './motion';
import { features as featuresScene, sendAnswer } from './scenes';

const SMALL = [
  { name: 'languages', icon: 'globe' },
  { name: 'links', icon: 'link' },
  { name: 'devices', icon: 'phone' },
] as const;
const ALERT_QUESTIONS = DEMO_QUESTIONS.filter(({ tag }) => tag !== 'COMPLAINT');

export function Features() {
  const { pick, locale } = useLocale();
  const { features } = useCopy();
  const [allergy, setAllergy] = useState<AnswerValue>('yes');
  const root = useRef<HTMLElement>(null);
  useMotion(root, featuresScene);

  const sent = useRef(allergy);
  useEffect(() => {
    if (sent.current === allergy) return;
    sent.current = allergy;
    sendAnswer(root.current!);
  }, [allergy]);

  const details = EXAMPLE.allergyDetails[locale];
  // Про препараты пациент ещё не ответил: врач видит «не указано», а не «нет»
  const summary = buildSummary(
    ALERT_QUESTIONS,
    new Map<string, AnswerValue>([
      [ALLERGY.id, allergy],
      [ALLERGY_DETAILS.id, details],
    ]),
  );

  return (
    <section ref={root} id="features" className="features" aria-labelledby="features-title">
      <div className="wrap">
        <header>
          <h2 id="features-title">{features.title}</h2>
          <p className="lead">{features.text}</p>
        </header>
        <div className="cards" data-reveal>
          <article className="card-panel">
            <TileIcon name="form" />
            <h3>{features.intake.title}</h3>
            <p>{features.intake.text}</p>
            <div className="branch">
              <p id="feature-allergy" className="screen-title">
                {pick(ALLERGY)}
              </p>
              <QuestionField
                question={ALLERGY}
                value={allergy}
                labelledBy="feature-allergy"
                onChange={(value) => setAllergy(value ?? 'yes')}
              />
              <div className="branch-next" data-open={allergy === 'yes'}>
                <p className="screen-title">{pick(ALLERGY_DETAILS)}</p>
                <p>{details}</p>
              </div>
            </div>
            <span className="answer-dot" aria-hidden="true" />
          </article>
          <article className="card-panel">
            <TileIcon name="layers" />
            <h3>{features.summary.title}</h3>
            <p>{features.summary.text}</p>
            <div className="sheet" role="status">
              <SummaryView summary={summary} />
            </div>
          </article>
        </div>
        <div className="cards cards-small" data-reveal>
          {SMALL.map(({ name, icon }) => (
            <article key={name} className="card-panel">
              <TileIcon name={icon} />
              <h3>{features[name].title}</h3>
              <p>{features[name].text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
