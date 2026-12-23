import { lazy, Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Route, Routes } from 'react-router';
import { PatientPage } from './patient/PatientPage';
import { LocaleSwitch } from './ui/LocaleSwitch';

// Кабинеты сотрудников не грузим на телефон пациента
const StaffRoutes = lazy(() => import('./staff/StaffRoutes'));

export function App() {
  const { t } = useTranslation();
  return (
    <Suspense
      fallback={
        <main className="page">
          <p>{t('loading')}</p>
        </main>
      }
    >
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/i/:token" element={<PatientPage />} />
        <Route path="/staff/*" element={<StaffRoutes />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}

function HomePage() {
  const { t } = useTranslation();
  return (
    <main className="page">
      <LocaleSwitch />
      <section className="card">
        <h1>{t('home.title')}</h1>
        <p>{t('home.description')}</p>
        <Link to="/staff">{t('home.staff')}</Link>
      </section>
    </main>
  );
}

function NotFoundPage() {
  const { t } = useTranslation();
  return (
    <main className="page">
      <h1>{t('notFound.title')}</h1>
      <Link to="/">{t('notFound.home')}</Link>
    </main>
  );
}
