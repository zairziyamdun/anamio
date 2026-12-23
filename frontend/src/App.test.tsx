import 'fake-indexeddb/auto';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { App } from './App';
import i18n from './i18n';

const open = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );

describe('App', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('ru');
  });

  afterEach(cleanup);

  it('переключает язык и запоминает выбор', async () => {
    open('/');
    // Главная загружается отдельным чанком: под нагрузкой секунды по умолчанию не хватает
    const [button] = await screen.findAllByRole(
      'button',
      { name: 'Қазақша' },
      { timeout: 4000 },
    );
    fireEvent.click(button!);
    await screen.findByRole('heading', { level: 1, name: /^Қабылдауыңыз/ });
    expect(document.documentElement.lang).toBe('kk');
    expect(localStorage.getItem('anamio.locale')).toBe('kk');
  });

  it('по ссылке пациента сначала просит код', async () => {
    open(`/i/${'a'.repeat(32)}`);
    await screen.findByRole('button', { name: 'Получить код' });
  });
});
