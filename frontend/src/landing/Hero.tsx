import { type ReactNode, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { useLocale } from '../i18n/use-locale';
import { useCopy } from './copy';
import { demoVisit, EXAMPLE } from './demo-session';
import doctor from './doctor.webp';
import './hero.css';
import { Icon } from './icons';
import { POINTER, useMotion, WIDE } from './motion';
import { heroDepth, heroEntrance, heroPointer } from './scenes';

const BENEFIT_ICONS = ['clock', 'layers', 'shield'] as const;
const STEP_ICONS = ['mail', 'form', 'stethoscope'] as const;

export function Hero({ demoLink }: { demoLink: ReactNode }) {
  const { hero } = useCopy();
  const root = useRef<HTMLElement>(null);
  useMotion(root, heroEntrance);
  useMotion(root, heroDepth, WIDE);
  useMotion(root, heroPointer, `${WIDE} and ${POINTER}`);
  return (
    <section ref={root} className="hero">
      <div className="hero-text">
        <p className="hero-badge">{hero.badge}</p>
        {/* Сцена разбивает заголовок на строки: для другого языка нужен новый элемент */}
        <h1 key={hero.title}>{hero.title}</h1>
        <p className="hero-lead">{hero.text}</p>
        <div className="actions">
          {demoLink}
          <Link to="/staff" className="button outline">
            {hero.staff}
          </Link>
        </div>
        <ul className="hero-benefits">
          {hero.benefits.map((text, index) => (
            <li key={index}>
              <Icon name={BENEFIT_ICONS[index]!} />
              {text}
            </li>
          ))}
        </ul>
      </div>
      <HeroFigure />
      <ol className="hero-steps">
        {hero.steps.map(({ title, text }, index) => (
          <li key={index}>
            <span className="hero-step-icon">
              <Icon name={STEP_ICONS[index]!} />
            </span>
            <div>
              <p className="hero-step-title">
                <span aria-hidden="true">0{index + 1}</span> {title}
              </p>
              <p>{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Врач читает сводку, собранную из анкеты: иллюстрация, а не элементы управления. */
function HeroFigure() {
  const { t } = useTranslation();
  const { hero } = useCopy();
  const { figure } = hero;
  const { locale, formatDateTime } = useLocale();
  return (
    <div className="hero-figure" role="img" aria-label={figure.label}>
      <img src={doctor} alt="" width="982" height="772" fetchPriority="high" />
      <div className="hero-cards">
        <div className="hero-form">
          <div>
            <p className="hero-form-title">
              <Icon name="person" />
              {figure.form}
            </p>
            <p className="hero-form-progress">{t('form.progress', { current: 5, total: 7 })}</p>
            <div className="hero-form-bar" />
            <p className="hero-form-question">{figure.question}</p>
            <p className="hero-option checked">
              <span>
                <Icon name="check" />
              </span>
              {figure.options[0]}
            </p>
            <p className="hero-option">
              <span />
              {figure.options[1]}
            </p>
          </div>
        </div>
        <div className="hero-summary">
          <div className="hero-patient">
            <span>
              <Icon name="person" />
            </span>
            <div>
              <p>{figure.patient}</p>
              <p>{formatDateTime(demoVisit())}</p>
            </div>
            <p className="hero-filled">
              {figure.filled}
              <Icon name="check" />
            </p>
          </div>
          <dl>
            <div className="alert">
              <dt>
                <span>
                  <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
                    <path className="sign" d="M12 3.5 22 20.5H2z" />
                    <path className="mark" d="M12 9.5v5m0 2.700v.1" />
                  </svg>
                </span>
                {figure.allergies}
              </dt>
              <dd>{EXAMPLE.allergyDetails[locale]}</dd>
            </div>
            <div>
              <dt>
                <span>
                  <Icon name="pill" />
                </span>
                {figure.medication}
              </dt>
              <dd>{figure.noMedication}</dd>
            </div>
            <div>
              <dt>
                <span>
                  <Icon name="form" />
                </span>
                {t('card.section.COMPLAINT')}
              </dt>
              <dd>{EXAMPLE.complaint[locale]}</dd>
            </div>
          </dl>
        </div>
        <span className="answer-dot" />
      </div>
    </div>
  );
}
