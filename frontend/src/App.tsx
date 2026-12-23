import { lazy, Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, Route, Routes } from 'react-router';
import { PatientPage } from './patient/PatientPage';

// Главную и кабинеты сотрудников не грузим на телефон пациента
const LandingRoutes = lazy(() => import('./landing/LandingRoutes'));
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
        <Route path="/" element={<LandingRoutes page="home" />} />
        <Route path="/privacy" element={<LandingRoutes page="privacy" />} />
        <Route path="/i/:token" element={<PatientPage />} />
        <Route path="/staff/*" element={<StaffRoutes />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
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
