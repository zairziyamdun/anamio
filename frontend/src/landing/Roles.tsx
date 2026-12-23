import { type ReactNode, useRef } from 'react';
import { Link } from 'react-router';
import { IntakeStatus } from '../staff/IntakeStatus';
import { useCopy } from './copy';
import { Icon, TileIcon } from './icons';
import { useMotion } from './motion';
import { roles as rolesScene } from './scenes';

/** Две стороны одного приёма: что получает пациент и что видит сотрудник. */
export function Roles({ demoLink, messageLink }: { demoLink: ReactNode; messageLink: ReactNode }) {
  const { roles } = useCopy();
  const root = useRef<HTMLElement>(null);
  useMotion(root, rolesScene);

  return (
    <section ref={root} className="roles" aria-labelledby="roles-title">
      <div className="wrap">
        <header>
          <h2 id="roles-title">{roles.title}</h2>
        </header>
        <div className="role-panels" data-reveal>
          <article className="panel">
            <TileIcon name="person" />
            <h3>{roles.patient.title}</h3>
            <p>{roles.patient.text}</p>
            <div className="fragment bubble">
              <p className="hint">{roles.message.from}</p>
              <p>{roles.message.text}</p>
              {messageLink}
              <span className="typing" aria-hidden="true">
                <span />
                <span />
                <span />
              </span>
            </div>
            {demoLink}
          </article>
          <article className="panel">
            <TileIcon name="stethoscope" />
            <h3>{roles.staff.title}</h3>
            <p>{roles.staff.text}</p>
            <ul className="fragment schedule">
              <li>
                <time>09:00</time> <span>Вымышленная Жанар</span>{' '}
                <IntakeStatus status="CONFIRMED" />
              </li>
              <li>
                <time>10:00</time> <span>Вымышленный Алихан</span>{' '}
                <IntakeStatus status="SUBMITTED" />
              </li>
              <li>
                <time>10:30</time> <span>Вымышленная Ольга</span>{' '}
                <IntakeStatus status="IN_PROGRESS" />
              </li>
            </ul>
            <Link to="/staff" className="button outline">
              {roles.staff.action}
              <Icon name="arrow" />
            </Link>
          </article>
        </div>
      </div>
    </section>
  );
}
