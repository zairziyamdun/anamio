import { type ReactNode, useRef } from 'react';
import { Link } from 'react-router';
import { useCopy } from './copy';
import { POINTER, useMotion } from './motion';
import { magnet, openPanel } from './scenes';

export function Closing({ demoLink }: { demoLink: ReactNode }) {
  const copy = useCopy();
  const root = useRef<HTMLElement>(null);
  useMotion(root, openPanel);
  useMotion(root, magnet, POINTER);
  return (
    <section ref={root} className="cta" aria-labelledby="cta-title">
      <div className="wrap">
        <div className="cta-panel inverse">
          <h2 id="cta-title">
            {copy.cta.title.map((line, index) => (
              <span key={index}>{line} </span>
            ))}
          </h2>
          <div className="actions">
            {demoLink}
            <Link to="/staff" className="button outline">
              {copy.login}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
