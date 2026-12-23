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
    fireEvent.click(screen.getByRole('button', { name: 'Қазақша' }));
    await screen.findByRole('heading', { name: 'Қабылдау алдындағы сауалнама' });
    expect(document.documentElement.lang).toBe('kk');
    expect(localStorage.getItem('anamio.locale')).toBe('kk');
  });

  it('по ссылке пациента сначала просит код', async () => {
    open(`/i/${'a'.repeat(32)}`);
    await screen.findByRole('button', { name: 'Получить код' });
  });
});
