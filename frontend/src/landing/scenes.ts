import { gsap } from 'gsap';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { SplitText } from 'gsap/SplitText';
import { canAnimate, reveal } from './motion';

/**
 * Сцены главной: путь одного ответа — анкета, сводка, шифрование.
 * Каждая играет один раз и заканчивается состоянием, описанным в разметке и CSS.
 */

/** Первый экран: заголовок выходит построчно, ответ перелетает из анкеты в сводку. */
export function heroEntrance(hero: HTMLElement) {
  titleByLines(hero.querySelector('h1')!);
  answerToSummary(hero.querySelector<HTMLElement>('.hero-cards')!);
}

function titleByLines(title: HTMLElement) {
  gsap.registerPlugin(SplitText);
  // autoSplit пересчитает строки, когда загрузится шрифт
  SplitText.create(title, {
    type: 'lines',
    autoSplit: true,
    // Анимацию нужно вернуть: SplitText перенесёт её на новые строки. Это не промис, хотя есть then
    // eslint-disable-next-line @typescript-eslint/no-misused-promises
    onSplit: (split) =>
      gsap.from(split.lines, {
        opacity: 0,
        y: 24,
        duration: 0.7,
        ease: 'power2.out',
        stagger: 0.1,
        // Дальше переносами снова управляет браузер
        onComplete: () => {
          split.revert();
        },
      }),
  });
}

/** Фото отстаёт от прокрутки, карточки её опережают: между ними появляется глубина. */
export function heroDepth(hero: HTMLElement) {
  gsap
    .timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: hero, start: 0, end: 'bottom top', scrub: true },
    })
    .fromTo('.hero-figure > img', { y: 0 }, { y: 40 }, 0)
    .fromTo('.hero-cards', { y: 0 }, { y: -48 }, 0);
}

/** Карточки слегка тянутся за курсором: сводка ближе к зрителю и сдвигается сильнее. */
export function heroPointer(hero: HTMLElement) {
  const cards = [
    { card: hero.querySelector('.hero-form')!, reach: 3 },
    { card: hero.querySelector('.hero-summary')!, reach: 6 },
  ];
  const shift = (x: number, y: number) => {
    // Пока карточки появляются, их положением управляет сцена
    if (cards.some(({ card }) => gsap.isTweening(card) && !gsap.getTweensOf(card).some(isShift)))
      return;
    for (const { card, reach } of cards) {
      gsap.to(card, {
        id: SHIFT,
        x: x * reach,
        y: y * reach,
        duration: 0.6,
        ease: 'power2.out',
        overwrite: 'auto',
      });
    }
  };
  const move = (event: PointerEvent) => {
    const box = hero.getBoundingClientRect();
    shift(
      ((event.clientX - box.left) / box.width) * 2 - 1,
      ((event.clientY - box.top) / box.height) * 2 - 1,
    );
  };
  const leave = () => shift(0, 0);
  hero.addEventListener('pointermove', move);
  hero.addEventListener('pointerleave', leave);
  return () => {
    hero.removeEventListener('pointermove', move);
    hero.removeEventListener('pointerleave', leave);
  };
}

const SHIFT = 'pointer';
const isShift = (tween: gsap.core.Tween) => tween.vars.id === SHIFT;

function answerToSummary(figure: HTMLElement) {
  gsap.registerPlugin(DrawSVGPlugin);
  const find = (selector: string) => figure.querySelector<HTMLElement>(selector)!;
  const form = find('.hero-form');
  const dot = find('.answer-dot');
  const [box, emptyBox] = figure.querySelectorAll<HTMLElement>('.hero-option span');
  // На телефоне анкеты нет: сводка просто собирается по строкам
  const withForm = getComputedStyle(form).display !== 'none';
  // Точки пути измеряем до того, как карточки сдвинутся в начальное положение
  const from = center(box!, figure);
  const to = center(find('.alert dt span'), figure);

  const card = { opacity: 0, y: 24, duration: 0.6 };
  const scene = gsap.timeline({
    defaults: { ease: 'power2.out' },
    scrollTrigger: { trigger: figure, start: 'top 75%', once: true },
  });

  if (withForm) {
    scene
      .from(form, card, 0)
      .from(
        box!,
        {
          backgroundColor: getComputedStyle(emptyBox!).backgroundColor,
          duration: 0.2,
          clearProps: 'backgroundColor',
        },
        0.7,
      )
      .from(box!.querySelector('path'), { drawSVG: 0, duration: 0.3 }, 0.75)
      .fromTo(
        '.hero-form-bar',
        { '--progress': '43%' },
        { '--progress': '57%', duration: 0.5, clearProps: '--progress' },
        0.75,
      )
      .set(dot, { x: from.x, y: from.y, xPercent: -50, yPercent: -50 }, 0)
      .to(dot, { opacity: 1, duration: 0.15 }, 0.95)
      // Разное ускорение по осям даёт дугу
      .to(dot, { x: to.x, duration: 0.6, ease: 'power1.inOut' }, 1)
      .to(dot, { y: to.y, duration: 0.6, ease: 'power2.in' }, 1)
      .to(dot, { opacity: 0, scale: 2, duration: 0.25 }, 1.6);
  }

  const rows = withForm ? 1.55 : 0.4;
  scene
    .from('.hero-summary', card, withForm ? 0.2 : 0)
    .from('.hero-summary dl > .alert', { opacity: 0, scale: 0.96, duration: 0.4 }, rows)
    .from(
      '.hero-summary dl > :not(.alert)',
      { opacity: 0, y: 8, duration: 0.4, stagger: 0.15 },
      rows + 0.2,
    )
    .from('.hero-filled', { opacity: 0, scale: 0.9, duration: 0.3 }, rows + 0.65);
}

function center(element: Element, parent: Element) {
  const box = element.getBoundingClientRect();
  const origin = parent.getBoundingClientRect();
  return {
    x: box.left + box.width / 2 - origin.left,
    y: box.top + box.height / 2 - origin.top,
  };
}

/** «Кому нужен»: бот печатает и присылает сообщение, расписание заполняется по строкам. */
export function roles(root: HTMLElement) {
  reveal(root);
  const bubble = root.querySelector('.bubble')!;
  gsap
    .timeline({ scrollTrigger: { trigger: bubble, start: 'top 85%', once: true } })
    .to('.typing', { opacity: 1, duration: 0.2 }, 0.3)
    .fromTo(
      '.typing span',
      { opacity: 0.3 },
      { opacity: 1, duration: 0.25, stagger: { each: 0.15, repeat: 2, yoyo: true } },
      0.3,
    )
    .to('.typing', { opacity: 0, duration: 0.15 }, 1.4)
    .from(
      bubble.querySelectorAll('.hint ~ :not(.typing)'),
      { opacity: 0, y: 8, duration: 0.4, ease: 'power2.out', stagger: 0.12 },
      1.5,
    );
  gsap.from(root.querySelectorAll('.schedule li'), {
    opacity: 0,
    y: 8,
    duration: 0.4,
    ease: 'power2.out',
    stagger: 0.15,
    delay: 0.4,
    scrollTrigger: { trigger: root.querySelector('.schedule'), start: 'top 85%', once: true },
  });
}

/** «Возможности»: карточки выходят группами, знаки малых карточек прорисовываются. */
export function features(root: HTMLElement) {
  gsap.registerPlugin(DrawSVGPlugin);
  reveal(root);
  const small = root.querySelector('.cards-small')!;
  gsap.from(small.querySelectorAll('.icon > *'), {
    drawSVG: 0,
    duration: 0.8,
    ease: 'power2.inOut',
    stagger: 0.1,
    delay: 0.3,
    scrollTrigger: { trigger: small, start: 'top 85%', once: true },
  });
}

/** Ответ об аллергии изменился: от вопроса к сводке пробегает точка. Сводка её не ждёт. */
export function sendAnswer(root: HTMLElement) {
  if (!canAnimate()) return;
  const dot = root.querySelector<HTMLElement>('.answer-dot')!;
  const from = center(root.querySelector('.choice:has(:checked)')!, dot.parentElement!);
  const sheet = root.querySelector('.sheet')!;
  // Останавливаемся на краю сводки: знак предупреждения закрывать нельзя
  const to = {
    x: sheet.getBoundingClientRect().left - dot.parentElement!.getBoundingClientRect().left,
    y: center(sheet.querySelector('.notice-icon') ?? sheet, dot.parentElement!).y,
  };
  gsap.killTweensOf(dot);
  gsap
    .timeline()
    .set(dot, { x: from.x, y: from.y, xPercent: -50, yPercent: -50, scale: 1, opacity: 0 })
    .to(dot, { opacity: 1, duration: 0.1 })
    .to(dot, { x: to.x, duration: 0.6, ease: 'power1.inOut' }, 0)
    .to(dot, { y: to.y, duration: 0.6, ease: 'power2.in' }, 0)
    .to(dot, { opacity: 0, scale: 2, duration: 0.25 }, 0.6);
}

/** Демо: рамка дорастает до полного размера вместе с прокруткой. */
export function growFrame(root: HTMLElement) {
  const frame = root.querySelector('.demo-frame');
  gsap.fromTo(
    frame,
    { scale: 0.96 },
    {
      scale: 1,
      ease: 'none',
      scrollTrigger: { trigger: frame, start: 'top 95%', end: 'top 50%', scrub: true },
    },
  );
}

/** «Как это работает»: линия идёт за прокруткой и у каждого шага оживляет знак. */
export function steps(root: HTMLElement) {
  gsap.registerPlugin(DrawSVGPlugin);
  reveal(root);

  const items = root.querySelectorAll('li');
  const line = gsap.timeline({
    defaults: { ease: 'none', duration: 1 },
    scrollTrigger: {
      trigger: root.querySelector('ol'),
      start: 'top 85%',
      end: 'bottom 70%',
      scrub: 0.6,
    },
  });
  const icons = [envelope, lines, stack, tube];
  items.forEach((item, index) => {
    const icon = icons[index]?.(item);
    // Небольшой сдвиг: обратный вызов в нулевой точке линия пропустила бы
    if (icon) line.call(() => void icon.play(), undefined, index + 0.05);
    if (index < items.length - 1) line.fromTo(item, { '--line': 0 }, { '--line': 1 }, index);
  });
}

const iconTimeline = () =>
  gsap.timeline({ paused: true, defaults: { duration: 0.5, ease: 'power2.out' } });

/** Конверт открывается и закрывается. */
const envelope = (item: Element) =>
  iconTimeline()
    .to(item.querySelector('.flap'), { scaleY: -0.4, transformOrigin: '50% 0%' })
    .to(item.querySelector('.flap'), { scaleY: 1 }, '+=0.15');

/** В анкете появляются строки. */
const lines = (item: Element) =>
  iconTimeline().from(item.querySelectorAll('.line'), { drawSVG: 0, stagger: 0.15 });

/** Слои ложатся друг под друга. */
const stack = (item: Element) =>
  iconTimeline().from(item.querySelectorAll('.layer'), {
    y: (index: number) => -4.5 * (index + 1),
    opacity: 0,
    stagger: 0.12,
  });

/** Стетоскоп прорисовывается до головки. */
const tube = (item: Element) =>
  iconTimeline()
    .from(item.querySelector('.tube'), { drawSVG: 0, duration: 0.7 })
    .from(item.querySelector('.bell'), { scale: 0, transformOrigin: '50% 50%', duration: 0.3 });

const HEX = '0123456789abcdef';

/** Ответ посимвольно, слева направо, сменяется шифротекстом той же длины. */
export function cipherText(plain: string, cipher: string, progress: number) {
  const step = Math.floor(progress * 24);
  return Array.from(cipher, (char, index) => {
    const local = (progress - (index / cipher.length) * 0.6) / 0.4;
    if (local >= 1) return char;
    if (local <= 0) return plain[index] ?? ' ';
    return HEX[(index * 7 + step * 5) % HEX.length];
  }).join('');
}

/** «Безопасность»: ответ шифруется, код набирается, журнал пишется построчно. */
export function security(root: HTMLElement) {
  reveal(root);
  typeIn(root.querySelector('.code-digits')!, 0.18);
  typeIn(root.querySelector('.log')!, 0.3);
  return encrypt(root);
}

/** Части появляются по одной, как при наборе. */
function typeIn(list: Element, each: number) {
  gsap.from(list.children, {
    opacity: 0,
    y: 6,
    duration: 0.25,
    ease: 'power2.out',
    stagger: each,
    delay: 0.6,
    scrollTrigger: { trigger: list, start: 'top 85%', once: true },
  });
}

/** Ответ превращается в шифротекст, и замок защёлкивается. */
function encrypt(root: HTMLElement) {
  const code = root.querySelector<HTMLElement>('[data-plain]')!;
  const cipher = code.textContent;
  const state = { progress: 0 };
  const show = () => {
    code.textContent = cipherText(code.dataset.plain ?? '', cipher, state.progress);
  };
  show();

  gsap
    .timeline({ scrollTrigger: { trigger: code, start: 'top 85%', once: true } })
    .to(state, { progress: 1, duration: 1.5, ease: 'none', onUpdate: show }, 0.6)
    .from(root.querySelector('.shackle'), { y: -2.5, duration: 0.25, ease: 'power2.in' });

  return () => {
    code.textContent = cipher;
  };
}

/** Призыв: зелёная панель раскрывается из центра, строки поднимаются следом. */
export function openPanel(root: HTMLElement) {
  const panel = root.querySelector<HTMLElement>('.cta-panel')!;
  const round = `round ${getComputedStyle(panel).borderTopLeftRadius}`;
  gsap
    .timeline({
      defaults: { ease: 'power2.out', duration: 0.6 },
      scrollTrigger: { trigger: panel, start: 'top 85%', once: true },
    })
    .fromTo(
      panel,
      { clipPath: `inset(0% 50% 0% 50% ${round})` },
      {
        clipPath: `inset(0% 0% 0% 0% ${round})`,
        duration: 0.9,
        ease: 'power3.inOut',
        clearProps: 'clipPath',
      },
    )
    .from(
      [...panel.querySelectorAll('h2 span'), panel.querySelector('.actions')],
      { opacity: 0, y: 20, stagger: 0.12 },
      0.5,
    );
}

/** Главная кнопка призыва слегка тянется к курсору. */
export function magnet(root: HTMLElement) {
  const button = root.querySelector<HTMLElement>('.on-inverse')!;
  const pull = (x: number, y: number) => {
    gsap.to(button, { x, y, duration: 0.4, ease: 'power2.out', overwrite: true });
  };
  const move = (event: PointerEvent) => {
    // Центр считаем без текущего сдвига, иначе кнопка будет дрожать
    const box = button.getBoundingClientRect();
    const x = event.clientX - (box.left + box.width / 2 - Number(gsap.getProperty(button, 'x')));
    const y = event.clientY - (box.top + box.height / 2 - Number(gsap.getProperty(button, 'y')));
    pull((x / box.width) * 12, (y / box.height) * 8);
  };
  const leave = () => pull(0, 0);
  button.addEventListener('pointermove', move);
  button.addEventListener('pointerleave', leave);
  return () => {
    button.removeEventListener('pointermove', move);
    button.removeEventListener('pointerleave', leave);
  };
}

/** «Вопросы»: линии прорисовываются слева направо. */
export function drawLines(root: HTMLElement) {
  const items = root.querySelectorAll('details');
  gsap.fromTo(
    items,
    { '--line': 0 },
    {
      '--line': 1,
      duration: 0.8,
      ease: 'power2.inOut',
      stagger: 0.1,
      scrollTrigger: { trigger: items[0], start: 'top 85%', once: true },
    },
  );
}
