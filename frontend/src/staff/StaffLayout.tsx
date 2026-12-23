import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, NavLink, Outlet, useLocation } from 'react-router';
import { api } from '../api/client';
import type { components } from '../api/schema';
import { LocaleSwitch } from '../ui/LocaleSwitch';
import { LoadState } from './LoadState';
import { LoginForm } from './LoginForm';
import { useLoad } from './use-load';

type User = components['schemas']['UserDto'];

const SECTIONS = {
  DOCTOR: [{ to: '/staff/appointments', label: 'staff.appointments' }],
  ADMIN: [
    { to: '/staff/registry', label: 'staff.registry' },
    { to: '/staff/templates', label: 'staff.templates' },
    { to: '/staff/demo', label: 'staff.demoPhone' },
  ],
} as const;

const loadMe = () => api.GET('/api/auth/me');

export function StaffLayout() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const me = useLoad(loadMe);
  const [loggedIn, setLoggedIn] = useState<User | null>(null);

  if (me.status === 401 && !loggedIn) {
    return (
      <LoginForm
        onLogin={(user) => {
          setLoggedIn(user);
          me.reload();
        }}
      />
    );
  }
  const user = me.data ?? loggedIn;
  if (!user) {
    return (
      <main className="page">
        <LoadState status={me.status} reload={me.reload} />
      </main>
    );
  }

  const sections = SECTIONS[user.role];
  // Чужой раздел или корень — в первый доступный
  if (!sections.some(({ to }) => pathname.startsWith(to))) return <Navigate to={sections[0].to} replace />;

  async function logout() {
    await api.POST('/api/auth/logout').catch(() => undefined);
    // Полная перезагрузка убирает из памяти всё, что видел сотрудник
    window.location.assign('/staff');
  }

  return (
    <>
      <header className="topbar">
        <strong>Anamio</strong>
        <nav aria-label={t('staff.navigation')}>
          {sections.map(({ to, label }) => (
            <NavLink key={to} to={to}>
              {t(label)}
            </NavLink>
          ))}
        </nav>
        <LocaleSwitch />
        <span className="topbar-user">{user.fullName}</span>
        <button type="button" className="button ghost" onClick={() => void logout()}>
          {t('staff.logout')}
        </button>
      </header>
      <main className="page page-wide">
        <Outlet />
      </main>
    </>
  );
}
