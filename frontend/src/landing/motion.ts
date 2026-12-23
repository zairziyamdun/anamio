import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { type RefObject, useEffect, useLayoutEffect } from 'react';
import { useLocale } from '../i18n/use-locale';

/**
 * Анимации главной. Разметка и CSS описывают конечное состояние, поэтому при
 * prefers-reduced-motion страница просто остаётся такой, как есть.
 */

/** В jsdom нет раскладки и шрифтов: там анимации не запускаем. */
const supported = () => 'matchMedia' in window && 'fonts' in document;

/** Может вернуть очистку — для того, что GSAP не откатит сам. */
type Animate = (root: HTMLElement) => void | (() => void);

const CALM = '(prefers-reduced-motion: no-preference)';
/** Первый экран в две колонки: глубина уместна только здесь. */
export const WIDE = '(min-width: 76.0625rem)';
export const NOT_PHONE = '(min-width: 47.5625rem)';
/** Мышь или тачпад: на касание эффекты курсора не вешаем. */
export const POINTER = '(hover: hover) and (pointer: fine)';

/** Для анимаций по действию человека, а не по прокрутке. */
export const canAnimate = () => supported() && window.matchMedia(CALM).matches;

/**
 * @param animate функция уровня модуля: новая функция на каждый рендер перезапустит анимацию.
 * @param query дополнительное условие: ширина экрана или тип указателя.
 */
export function useMotion(root: RefObject<HTMLElement | null>, animate: Animate, query?: string) {
  useLayoutEffect(() => {
    const element = root.current;
    if (!element || !supported()) return;
    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia(element);
    media.add(query ? `${CALM} and ${query}` : CALM, () => animate(element));
    return () => media.revert();
  }, [root, animate, query]);
}

/** Фрагменты интерфейса появляются по очереди — в порядке, в котором их видит человек. */
export function reveal(root: HTMLElement) {
  for (const group of root.querySelectorAll('[data-reveal]')) {
    gsap.from(group.children, {
      opacity: 0,
      y: 20,
      duration: 0.6,
      ease: 'power2.out',
      stagger: 0.12,
      // Иначе встроенный стиль перекроет подъём при наведении
      clearProps: 'transform,opacity',
      scrollTrigger: { trigger: group, start: 'top 85%', once: true },
    });
  }
}

/** Язык и шрифт меняют высоту секций: точки прокрутки нужно пересчитать. */
export function useMotionRefresh() {
  const { locale } = useLocale();
  useEffect(() => {
    if (!supported()) return;
    let current = true;
    void document.fonts.ready.then(() => {
      if (current) ScrollTrigger.refresh();
    });
    return () => {
      current = false;
    };
  }, [locale]);
}
