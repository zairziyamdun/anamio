import { type ReactNode, useEffect, useState } from 'react';
import { useLocation } from 'react-router';
import { Closing } from './Closing';
import { useCopy } from './copy';
import { DemoSection, type DemoTab } from './DemoSection';
import { Faq } from './Faq';
import { Features } from './Features';
import { Hero } from './Hero';
import { HowItWorks } from './HowItWorks';
import { Icon } from './icons';
import { LandingLayout } from './LandingLayout';
import { useMotionRefresh } from './motion';
import { Roles } from './Roles';
import { Security } from './Security';

export function LandingPage() {
  const copy = useCopy();
  const { hash } = useLocation();
  const [initialHash] = useState(hash);
  const [tab, setTab] = useState<DemoTab>('patient');
  useMotionRefresh();

  // Страница загружается отдельным файлом, и к якорю браузер сам уже не перейдёт.
  // Шрифт меняет высоту секций, поэтому после его загрузки переходим ещё раз.
  // Клики по якорям внутри страницы браузер обрабатывает сам
  useEffect(() => {
    if (!initialHash) return;
    let current = true;
    const scroll = () => {
      if (!current) return;
      document.getElementById(initialHash.slice(1))?.scrollIntoView({ behavior: 'instant' });
    };
    scroll();
    void document.fonts?.ready.then(scroll);
    return () => {
      current = false;
    };
  }, [initialHash]);

  const demoLink = (label: ReactNode, className: string) => (
    <a href="#demo" className={className} onClick={() => setTab('patient')}>
      {label}
    </a>
  );

  return (
    <LandingLayout>
      <Hero
        demoLink={demoLink(
          <>
            {copy.tryDemo}
            <Icon name="arrow" />
          </>,
          'button primary',
        )}
      />
      <Roles
        demoLink={demoLink(
          <>
            {copy.roles.patient.action}
            <Icon name="arrow" />
          </>,
          'button primary',
        )}
        messageLink={demoLink(copy.roles.message.link, 'bubble-link')}
      />
      <HowItWorks />
      <Features />
      <DemoSection tab={tab} onTab={setTab} />
      <Security />
      <Faq />
      <Closing demoLink={demoLink(copy.tryDemo, 'button on-inverse')} />
    </LandingLayout>
  );
}
