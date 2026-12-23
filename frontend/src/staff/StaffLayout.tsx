import '@fontsource-variable/onest';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Navigate, NavLink, Outlet, useLocation } from 'react-router';
import { api } from '../api/client';
import type { components } from '../api/schema';
import { Icon } from '../ui/icons';
import { LocaleSwitch } from '../ui/LocaleSwitch';
import { LogoMark } from '../ui/LogoMark';
import { Avatar } from './Avatar';
import { LoadState } from './LoadState';
import { LoginForm } from './LoginForm';
import './staff.css';
import { useLoad } from './use-load';

type User = components['schemas']['UserDto'];

const SECTIONS = {
  DOCTOR: [{ to: '/staff/appointments', label: 'staff.appointments', icon: 'calendar' }],
  ADMIN: [
    { to: '/staff/registry', label: 'staff.registry', icon: 'calendar' },
    { to: '/staff/templates', label: 'staff.templates', icon: 'form' },
    { to: '/staff/demo', label: 'staff.demoPhone', icon: 'phone' },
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
      <div className="staff">
        <main className="staff-main">
          <LoadState status={me.status} reload={me.reload} />
        </main>
      </div>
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
    <div className="staff staff-shell">
      <aside className="sidebar">
        <Link to="/staff" className="brand">
          <LogoMark />
          Anamio
        </Link>
        <nav aria-label={t('staff.navigation')}>
          {sections.map(({ to, label, icon }) => (
            <NavLink key={to} to={to}>
              <Icon name={icon} />
              {t(label)}
            </NavLink>
          ))}
        </nav>
        <LocaleSwitch compact />
        <div className="account">
          <Avatar name={user.fullName} />
          <p>
            <strong>{user.fullName}</strong>
            <span className="hint">{t(`staff.role.${user.role}`)}</span>
          </p>
          <button
            type="button"
            className="button ghost icon-button"
            aria-label={t('staff.logout')}
            title={t('staff.logout')}
            onClick={() => void logout()}
          >
            <Icon name="logout" />
          </button>
        </div>
      </aside>
      <main className="staff-main">
        <Outlet />
      </main>
    </div>
  );
}
