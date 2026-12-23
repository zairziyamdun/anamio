import { LandingPage } from './LandingPage';
import { PrivacyPage } from './PrivacyPage';

export default function LandingRoutes({ page }: { page: 'home' | 'privacy' }) {
  return page === 'home' ? <LandingPage /> : <PrivacyPage />;
}
