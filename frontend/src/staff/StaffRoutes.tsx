import { Route, Routes } from 'react-router';
import { AppointmentsPage } from './AppointmentsPage';
import { CardPage } from './CardPage';
import { DemoPhonePage } from './DemoPhonePage';
import { RegistryPage } from './RegistryPage';
import { StaffLayout } from './StaffLayout';

export default function StaffRoutes() {
  return (
    <Routes>
      <Route element={<StaffLayout />}>
        <Route path="appointments" element={<AppointmentsPage />} />
        <Route path="appointments/:id" element={<CardPage />} />
        <Route path="registry" element={<RegistryPage />} />
        <Route path="demo" element={<DemoPhonePage />} />
        <Route path="*" element={null} />
      </Route>
    </Routes>
  );
}
