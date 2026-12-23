import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { api } from '../api/client';
import i18n from '../i18n';
import StaffRoutes from './StaffRoutes';

const visit = (id: number, fullName: string, intakeStatus: string | null) => ({
  id: `visit-${id}`,
  startsAt: `2026-12-24T0${id}:00:00Z`,
  patient: { id: `patient-${id}`, fullName, birthDate: '1985-03-12' },
  doctor: { id: 'doctor', fullName: 'Тестова Айгуль', specialty: 'THERAPIST' },
  intakeStatus,
  linkSent: false,
});
const VISITS = [
  visit(4, 'Вымышленная Жанар', 'CONFIRMED'),
  visit(5, 'Вымышленный Алихан', 'SUBMITTED'),
  visit(6, 'Вымышленная Ольга', 'IN_PROGRESS'),
  visit(7, 'Вымышленный Олег', null),
];

let role: 'DOCTOR' | 'ADMIN';
const server = {
  onRequest({ request }: { request: Request }) {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/auth/me') {
      return Response.json({ id: 'me', email: 'me@anamio.test', fullName: 'Тестова Айгуль', role });
    }
    return Response.json(pathname.endsWith('/appointments') ? VISITS : []);
  },
};

async function open(as: typeof role) {
  role = as;
  render(
    <MemoryRouter initialEntries={['/staff']}>
      <Routes>
        <Route path="/staff/*" element={<StaffRoutes />} />
      </Routes>
    </MemoryRouter>,
  );
  await screen.findByText('Вымышленный Алихан');
}

const names = () =>
  within(screen.getByRole('main'))
    .getAllByText(/^Вымышленн/)
    .map((element) => element.textContent);

describe('кабинеты сотрудников', () => {
  beforeEach(async () => {
    api.use(server);
    // В jsdom нет модальных окон
    HTMLDialogElement.prototype.showModal = function showModal() {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function close() {
      this.open = false;
    };
    await i18n.changeLanguage('ru');
  });

  afterEach(() => {
    cleanup();
    api.eject(server);
  });

  it('счётчики считают приёмы и показывают только свою группу', async () => {
    await open('DOCTOR');
    expect(names()).toHaveLength(4);

    fireEvent.click(screen.getByRole('button', { name: /1\s*Ждут подтверждения/ }));
    expect(names()).toEqual(['Вымышленный Алихан']);
    fireEvent.click(screen.getByRole('button', { name: /1\s*Ждём пациента/ }));
    expect(names()).toEqual(['Вымышленная Ольга']);
  });

  it('поиск без совпадений предлагает показать все приёмы', async () => {
    await open('DOCTOR');
    const search = screen.getByRole('searchbox', { name: 'Найти пациента' });
    fireEvent.change(search, { target: { value: 'оль' } });
    expect(names()).toEqual(['Вымышленная Ольга']);

    fireEvent.change(search, { target: { value: 'нет такого' } });
    screen.getByText('Таких приёмов нет');
    fireEvent.click(screen.getByRole('button', { name: 'Показать все' }));
    expect(names()).toHaveLength(4);
  });

  it('врач видит только свой раздел, админ записывает пациента в окне', async () => {
    await open('DOCTOR');
    expect(within(screen.getByRole('navigation')).getAllByRole('link')).toHaveLength(1);
    cleanup();

    await open('ADMIN');
    expect(within(screen.getByRole('navigation')).getAllByRole('link')).toHaveLength(3);
    // QR — только там, где анкету ещё можно заполнить
    expect(screen.getAllByRole('button', { name: /^Показать QR/ })).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Новая запись' }));
    const dialog = within(screen.getByRole('dialog', { name: 'Новая запись' }));
    dialog.getByRole('button', { name: 'Записать и показать QR' });
    fireEvent.click(dialog.getByRole('button', { name: 'Закрыть' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});
