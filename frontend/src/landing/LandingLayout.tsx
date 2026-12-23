import '@fontsource-variable/onest';
import { type ReactNode, useEffect, useRef, useState } from 'react';
import { Link, NavigationType, useLocation, useNavigationType } from 'react-router';
import { LocaleSwitch } from '../ui/LocaleSwitch';
import { LogoMark } from '../ui/LogoMark';
import { useCopy } from './copy';
import './landing.css';
import './sections.css';
import './demo.css';
import './mobile.css';

export const EMAIL = 'zairziyamdun@gmail.com';
const SECTIONS = ['how', 'features', 'demo', 'security'] as const;

/** Раздел, который сейчас посередине экрана. */
function useCurrentSection() {
  const [current, setCurrent] = useState<string | null>(null);
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, isIntersecting } of entries) {
          setCurrent((previous) =>
            isIntersecting ? target.id : previous === target.id ? null : previous,
          );
        }
      },
      { rootMargin: '-50% 0px -50%' },
    );
    for (const id of SECTIONS) {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    }
    return () => observer.disconnect();
  }, []);
  return current;
}

/**
 * Роутер меняет страницу, но не прокрутку: ссылка без якоря открывает начало страницы.
 * «Назад» и «Вперёд» не трогаем — место на странице восстанавливает браузер.
 */
function useScrollToTop() {
  const { key, hash } = useLocation();
  const type = useNavigationType();
  const mounted = useRef(false);
  useEffect(() => {
    const behavior = mounted.current ? 'auto' : 'instant';
    mounted.current = true;
    if (type !== NavigationType.Pop && !hash) window.scrollTo({ top: 0, behavior });
  }, [key, hash, type]);
}

/** Шапка и подвал главной и политики конфиденциальности. */
export function LandingLayout({ children }: { children: ReactNode }) {
  const copy = useCopy();
  const current = useCurrentSection();
  useScrollToTop();
  const links = SECTIONS.map((id) => (
    <a key={id} href={`/#${id}`} aria-current={current === id ? 'location' : undefined}>
      {copy.nav[id]}
    </a>
  ));
  return (
    <div className="landing">
      <a className="skip" href="#content">
        {copy.skip}
      </a>
      <header className="site-header">
        <div className="wrap">
          <Logo />
          <nav aria-label={copy.nav.label} className="site-nav">
            {links}
          </nav>
          <LocaleSwitch compact />
          <Link to="/staff" className="button primary site-login">
            {copy.login}
          </Link>
          <Menu>
            {links}
            <Link to="/staff">{copy.login}</Link>
          </Menu>
        </div>
      </header>
      <main id="content" tabIndex={-1}>
        {children}
      </main>
      <footer className="site-footer">
        <div className="wrap">
          <div className="site-about">
            <Logo />
            <p>{copy.footer.text}</p>
          </div>
          <nav aria-label={copy.footer.product}>
            <h2>{copy.footer.product}</h2>
            {SECTIONS.map((id) => (
              <a key={id} href={`/#${id}`}>
                {copy.nav[id]}
              </a>
            ))}
          </nav>
          <div>
            <h2>{copy.footer.developer}</h2>
            <p>{copy.footer.developerName}</p>
            <a href="https://github.com/zairziyamdun" rel="noreferrer">
              {copy.footer.profile}
            </a>
            <a href="https://github.com/zairziyamdun/anamio" rel="noreferrer">
              {copy.footer.repository}
            </a>
          </div>
          <div>
            <h2>{copy.footer.contacts}</h2>
            <a href={`mailto:${EMAIL}`}>{EMAIL}</a>
            <a href="https://t.me/zair_zzz" rel="noreferrer">
              Telegram
            </a>
          </div>
          <div className="site-status">
            <p>
              <strong>MVP</strong> {copy.footer.status}
            </p>
            <Link to="/privacy">{copy.footer.privacy}</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

/** Меню узких экранов: закрывается по ссылке, Escape и уходу фокуса. */
function Menu({ children }: { children: ReactNode }) {
  const { nav } = useCopy();
  const menu = useRef<HTMLDetailsElement>(null);
  const close = () => {
    if (menu.current) menu.current.open = false;
  };
  return (
    <details
      ref={menu}
      className="site-menu"
      onClick={(event) => {
        if ((event.target as Element).closest('a')) close();
      }}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || !menu.current?.open) return;
        close();
        menu.current.querySelector('summary')?.focus();
      }}
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) close();
      }}
    >
      <summary>{nav.menu}</summary>
      <nav aria-label={nav.label}>{children}</nav>
    </details>
  );
}

function Logo() {
  return (
    <Link to="/" className="logo">
      <LogoMark />
      Anamio
    </Link>
  );
}
