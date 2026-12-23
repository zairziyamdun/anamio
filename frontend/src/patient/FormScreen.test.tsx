import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useSyncExternalStore } from 'react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import i18n from '../i18n';
import type { DraftStore, IntakeForm } from './draft-store';
import { FormScreen } from './FormScreen';
import type { IntakeApi } from './intake-api';
import { IntakeSession } from './intake-session';

const question = (id: string, extra: Partial<IntakeForm['questions'][number]> = {}) => ({
  id,
  type: 'TEXT' as const,
  required: true,
  textRu: id,
  textKk: id,
  options: [],
  scaleMin: null,
  scaleMax: null,
  conditions: [],
  ...extra,
});

const form: IntakeForm = {
  id: 'intake',
  titleRu: '',
  titleKk: '',
  doctorName: '',
  startsAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
  locale: 'ru',
  consentAt: new Date().toISOString(),
  questions: [
    question('Жалоба'),
    question('Болезни', {
      type: 'MULTIPLE_CHOICE',
      options: [
        { value: 'asthma', ru: 'Астма', kk: 'Демікпе' },
        { value: 'none', ru: 'Нет', kk: 'Жоқ', negative: true },
      ],
    }),
  ],
  answers: [],
};

const api = {
  verifyCode: () => Promise.resolve({ status: 200, data: { intakeId: 'intake' } }),
  getForm: () => Promise.resolve({ status: 200, data: form }),
} as unknown as IntakeApi;

const store: DraftStore = {
  load: () => Promise.resolve(undefined),
  save: () => Promise.resolve(),
  remove: () => Promise.resolve(),
  purge: () => Promise.resolve(),
};

function Screen({ session }: { session: IntakeSession }) {
  const state = useSyncExternalStore(session.subscribe, session.getState);
  return state.draft && <FormScreen session={session} state={state} draft={state.draft} />;
}

describe('FormScreen', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('ru');
    const session = new IntakeSession('token', api, store, () => 'ru');
    await session.verifyCode('123456');
    render(<Screen session={session} />);
  });

  afterEach(cleanup);

  const next = () => fireEvent.click(screen.getByRole('button', { name: 'Далее' }));

  it('остаётся на вопросе, пока пациент печатает', () => {
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'К' } });
    screen.getByRole('heading', { name: 'Жалоба' });
    next();
    screen.getByRole('heading', { name: 'Болезни' });
  });

  it('не пускает дальше без обязательного ответа', () => {
    next();
    expect(screen.getByRole('alert').textContent).toContain('Ответьте, чтобы продолжить');
    screen.getByRole('heading', { name: 'Жалоба' });
  });

  it('«Нет» снимает другие варианты, и наоборот', () => {
    fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Кашель' } });
    next();
    const checked = () =>
      screen.getAllByRole<HTMLInputElement>('checkbox').map((input) => input.checked);
    fireEvent.click(screen.getByRole('checkbox', { name: 'Астма' }));
    fireEvent.click(screen.getByRole('checkbox', { name: 'Нет' }));
    expect(checked()).toEqual([false, true]);
    fireEvent.click(screen.getByRole('checkbox', { name: 'Астма' }));
    expect(checked()).toEqual([true, false]);
  });
});
