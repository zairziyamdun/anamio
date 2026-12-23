import { useRef } from 'react';
import { useCopy } from './copy';
import { TileIcon } from './icons';
import { useMotion } from './motion';
import { steps } from './scenes';

const ICONS = ['mail', 'form', 'layers', 'stethoscope'] as const;

export function HowItWorks() {
  const { how } = useCopy();
  const root = useRef<HTMLElement>(null);
  useMotion(root, steps);
  return (
    <section ref={root} id="how" className="how" aria-labelledby="how-title">
      <div className="wrap">
        <header>
          <h2 id="how-title">{how.title}</h2>
        </header>
        <ol data-reveal>
          {how.steps.map(({ title, text }, index) => (
            <li key={index}>
              <TileIcon name={ICONS[index]!} />
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
