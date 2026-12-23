import { templateProblems } from '@anamio/shared';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import i18n from '../i18n';
import { DEMO_QUESTIONS } from './demo-session';
import { LandingPage } from './LandingPage';
import { PrivacyPage } from './PrivacyPage';

const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const doctorPanel = () => screen.getByRole('tabpanel', { name: /Интерфейс врача/ });

/** Отвечает на текущий вопрос и ждёт следующий. */
async function answer(question: string | RegExp, act: () => void) {
  await screen.findByRole('heading', { name: question });
  act();
  click('Далее');
}
const type = (text: string) => () =>
  fireEvent.change(within(screen.getByRole('tabpanel')).getByRole('textbox'), {
    target: { value: text },
  });
const choose = (name: string) => () =>
  fireEvent.click(within(screen.getByRole('tabpanel')).getByRole('radio', { name }));

describe('демо на главной', () => {
  const fetch = vi.fn();

  beforeEach(async () => {
    vi.stubGlobal('fetch', fetch);
    await i18n.changeLanguage('ru');
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>,
    );
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('показывает врачу аллергию, которую указал посетитель, и ничего не отправляет', async () => {
    fireEvent.click(await screen.findByRole('checkbox'));
    click('Начать');
    await answer('Что вас беспокоит?', type('Болит спина'));
    await answer('Как давно это началось?', () => undefined);
    await answer(/^Насколько/, choose('3'));
    await answer('Есть ли у вас аллергия?', choose('Да'));
    await answer('На что аллергия и как она проявляется?', type('Орехи, отёк'));
    await answer('Принимаете ли вы сейчас лекарства?', choose('Нет'));
    fireEvent.click(await screen.findByRole('button', { name: 'Отправить врачу' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Посмотреть глазами врача' }));

    const panel = within(doctorPanel());
    panel.getByText('Внимание: аллергия');
    panel.getByText('Орехи, отёк');
    expect(panel.queryByText(/Пенициллин/)).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('после подтверждения завершает путь и позволяет пройти его заново', () => {
    fireEvent.click(screen.getByRole('tab', { name: /Интерфейс врача/ }));
    click('Подтвердить и записать в карту');
    within(doctorPanel()).getByText(/^Записано в карту/);
    screen.getByRole('heading', { name: 'Путь пройден' });

    click('Начать заново');
    expect(screen.getByRole('tab', { selected: true }).id).toBe('tab-patient');
    fireEvent.click(screen.getByRole('tab', { name: /Интерфейс врача/ }));
    within(doctorPanel()).getByRole('button', { name: 'Подтвердить и записать в карту' });
  });

  it('в возможностях сводка меняется вместе с ответом, а пропуск — «не указано»', () => {
    const summary = within(
      screen.getByRole('heading', { name: 'Медицинская сводка' }).closest('article')!,
    );
    summary.getByText('Внимание: аллергия');
    fireEvent.click(
      within(screen.getByRole('radiogroup', { name: 'Есть ли у вас аллергия?' })).getByRole(
        'radio',
        { name: 'Нет' },
      ),
    );
    summary.getByText('Аллергия: пациент ответил «нет»');
    summary.getByText('Препараты: не указано — уточните у пациента');
  });

  it('до отправки показывает врачу вымышленный пример', () => {
    fireEvent.click(screen.getByRole('tab', { name: /Интерфейс врача/ }));
    within(doctorPanel()).getByText('Пенициллин, появляется сыпь');
  });

  it('демо-анкета проходит правила публикации', () => {
    expect(templateProblems({ titleRu: 'Демо', titleKk: 'Демо', questions: DEMO_QUESTIONS })).toEqual(
      [],
    );
  });
});

describe('переходы на главной', () => {
  const scrollTo = vi.fn();
  const scrollIntoView = vi.fn();
  const open = (path: string) =>
    render(
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
        </Routes>
      </MemoryRouter>,
    );

  beforeEach(async () => {
    vi.stubGlobal('scrollTo', scrollTo);
    Element.prototype.scrollIntoView = scrollIntoView;
    await i18n.changeLanguage('ru');
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    vi.clearAllMocks();
    Reflect.deleteProperty(Element.prototype, 'scrollIntoView');
  });

  it('логотип возвращает к началу страницы', () => {
    open('/');
    expect(scrollTo).not.toHaveBeenCalled();
    fireEvent.click(screen.getAllByRole('link', { name: 'Anamio' })[0]!);
    expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: 0 }));
  });

  it('политика открывается с начала', () => {
    open('/');
    fireEvent.click(screen.getByRole('link', { name: 'Политика конфиденциальности' }));
    screen.getByRole('heading', { level: 1, name: 'Политика конфиденциальности' });
    expect(scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'instant' });
  });

  it('адрес с якорем открывает нужный раздел', () => {
    open('/#features');
    expect(scrollIntoView.mock.contexts[0]).toBe(document.getElementById('features'));
  });
});
