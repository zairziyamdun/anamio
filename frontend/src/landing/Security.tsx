import { type ReactNode, useRef } from 'react';
import { useLocale } from '../i18n/use-locale';
import { useCopy } from './copy';
import type { Item } from './copy.ru';
import { EXAMPLE } from './demo-session';
import { type IconName, TileIcon } from './icons';
import { useMotion } from './motion';
import { security as securityScene } from './scenes';

/** Действия — как в backend/src/audit/audit.service.ts. */
const LOG = [
  ['09:41', 'intake.login'],
  ['09:46', 'intake.submitted'],
  ['09:58', 'intake.answers_viewed'],
  ['10:21', 'emr.confirmed'],
];

export function Security() {
  const { security } = useCopy();
  const { encryption, code, access, audit, more } = security;
  const { locale } = useLocale();
  const root = useRef<HTMLElement>(null);
  useMotion(root, securityScene);

  return (
    <section ref={root} id="security" className="security" aria-labelledby="security-title">
      <div className="wrap">
        <header>
          <h2 id="security-title">{security.title}</h2>
          <p className="lead">{security.text}</p>
        </header>

        {/* На телефоне карточки листаются вбок: с клавиатуры — стрелками, поэтому нужен фокус */}
        <div
          className="cards"
          role="group"
          aria-labelledby="security-title"
          tabIndex={0}
          data-reveal
        >
          <Mechanism icon="lock" {...encryption}>
            <dl className="facts">
              <div>
                <dt>{encryption.before}</dt>
                <dd>{EXAMPLE.allergyDetails[locale]}</dd>
              </div>
              <div>
                <dt>{encryption.after}</dt>
                {/* Байты вымышленные */}
                <dd>
                  <code data-plain={EXAMPLE.allergyDetails[locale]}>9f3c51e07ab2…97403bc</code>
                </dd>
              </div>
            </dl>
          </Mechanism>
          <Mechanism icon="key" {...code}>
            {/* Код вымышленный */}
            <p className="code-digits" aria-hidden="true">
              {Array.from('482915', (digit, index) => (
                <span key={index}>{digit}</span>
              ))}
            </p>
            <ul className="facts">
              {code.facts.map(({ value, label }) => (
                <li key={value}>
                  <strong>{value}</strong> {label}
                </li>
              ))}
            </ul>
          </Mechanism>
          <Mechanism icon="person" {...access}>
            <table className="facts">
              <thead className="visually-hidden">
                <tr>
                  {access.head.map((name) => (
                    <th key={name} scope="col">
                      {name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {access.rows.map(([role, scope]) => (
                  <tr key={role}>
                    <th scope="row">{role}</th>
                    <td>{scope}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Mechanism>
          <Mechanism icon="form" {...audit}>
            <ul className="facts log" aria-label={audit.log}>
              {LOG.map(([time, action]) => (
                <li key={time}>
                  <time>{time}</time> <code>{action}</code>
                </li>
              ))}
            </ul>
          </Mechanism>
        </div>

        <dl className="more">
          {more.map(({ title, text }, index) => (
            <div key={index}>
              <dt>{title}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

function Mechanism({ icon, title, text, children }: Item & { icon: IconName; children: ReactNode }) {
  return (
    <article className="card-panel">
      <TileIcon name={icon} />
      <h3>{title}</h3>
      <p>{text}</p>
      {children}
    </article>
  );
}
