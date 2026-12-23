import { useRef } from 'react';
import { useCopy } from './copy';
import { EMAIL } from './LandingLayout';
import { useMotion } from './motion';
import { drawLines } from './scenes';

export function Faq() {
  const { faq } = useCopy();
  const root = useRef<HTMLElement>(null);
  useMotion(root, drawLines);
  return (
    <section ref={root} className="faq" aria-labelledby="faq-title">
      <div className="wrap">
        <header>
          <h2 id="faq-title">{faq.title}</h2>
          <a href={`mailto:${EMAIL}`} className="button outline">
            {faq.ask}
          </a>
        </header>
        <div>
          {faq.items.map(({ title, text }, index) => (
            <details key={index} open={index === 0}>
              <summary>{title}</summary>
              <p>{text}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
