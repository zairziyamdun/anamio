import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { api } from './api/client';
import i18n from './i18n';

describe('App', () => {
  beforeEach(async () => {
    await i18n.changeLanguage('ru');
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('переключает язык и запоминает выбор', async () => {
    vi.spyOn(api, 'GET').mockResolvedValue({ data: { status: 'ok' }, response: new Response() });
    render(<App />);
    expect(screen.getByRole('status').textContent).toBe('Проверяем связь с сервером…');
    await screen.findByText('Сервер доступен');

    fireEvent.click(screen.getByRole('button', { name: 'Қазақша' }));

    await screen.findByRole('heading', { name: 'Қабылдау алдындағы сауалнама' });
    expect(document.documentElement.lang).toBe('kk');
    expect(localStorage.getItem('anamio.locale')).toBe('kk');
  });

  it('сообщает, что сервер недоступен', async () => {
    vi.spyOn(api, 'GET').mockRejectedValue(new TypeError('Failed to fetch'));
    render(<App />);
    await screen.findByText('Нет связи с сервером');
  });
});
