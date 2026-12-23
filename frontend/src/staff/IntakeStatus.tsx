import { useTranslation } from 'react-i18next';
import type { components } from '../api/schema';

export function IntakeStatus({ status }: { status: components['schemas']['IntakeStatus'] | null }) {
  const { t } = useTranslation();
  const key = status ?? 'NONE';
  return <span className={`status status-${key}`}>{t(`intakeStatus.${key}`)}</span>;
}
